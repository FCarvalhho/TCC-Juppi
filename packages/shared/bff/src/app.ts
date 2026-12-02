import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { IncomingMessage } from 'node:http';
import type { ApiMeta } from './types/api.ts';
import type { Config } from './config.ts';
import { readConfig } from './config.ts';
import type { JuppiGateway } from './gateways/juppiGateway.ts';
import { MockJuppiGateway, localDate } from './gateways/mockJuppiGateway.ts';
import { SessionStore } from './auth/sessionStore.ts';
import type { Channel, Session } from './auth/sessionStore.ts';
import { ApiError, assert } from './lib/errors.ts';
import * as validate from './lib/validation.ts';
import { readJson } from './http/json.ts';
import { createCoreApp } from './core/app.ts';

export function createApp(options: { config?: Config; gateway?: JuppiGateway; now?: () => number } = {}) {
  const config = options.config ?? readConfig();
  if (config.provider === 'http' && !options.gateway) return createCoreApp(config);
  const now = options.now ?? Date.now;
  const gateway = options.gateway ?? new MockJuppiGateway(() => new Date(now()));
  const sessions = new SessionStore(config.sessionTtlMs, now);
  const loginAttempts = new Map<string, { count: number; until: number }>();
  const cookie = (request: IncomingMessage, token: string, maxAge: number) => `juppi_session=${token}; Path=/api/v1/web; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${request.headers.origin?.startsWith('https://') ? '; Secure' : ''}`;
  const sessionData = (session: Session) => session.channel === 'web'
    ? { account: session.account, csrfToken: session.csrfToken }
    : { account: session.account, accessToken: session.token, expiresAt: new Date(session.expiresAt).toISOString() };

  const server = createServer({ maxHeaderSize: 16384, requestTimeout: 15000, headersTimeout: 10000 }, async (request, response) => {
    const meta: ApiMeta = { requestId: randomUUID(), mode: 'demo' };
    response.setHeader('X-Request-Id', meta.requestId);
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Referrer-Policy', 'same-origin');
    response.setHeader('X-Frame-Options', 'DENY');
    response.setHeader('Vary', 'Origin');
    const send = (data: unknown, status = 200) => {
      response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
      response.end(JSON.stringify({ data, meta }));
    };
    const method = (expected: string) => {
      if (request.method !== expected) {
        response.setHeader('Allow', expected);
        throw new ApiError(405, 'METHOD_NOT_ALLOWED', 'Método não permitido para esta rota.');
      }
    };
    try {
      const origin = request.headers.origin;
      if (origin) {
        assert(config.webOrigins.includes(origin), 403, 'ORIGIN_NOT_ALLOWED', 'Origem não autorizada.');
        response.setHeader('Access-Control-Allow-Origin', origin);
        response.setHeader('Access-Control-Allow-Credentials', 'true');
        response.setHeader('Access-Control-Expose-Headers', 'X-Request-Id');
      }
      const url = new URL(request.url ?? '/', 'http://localhost');
      const imageRoute = /^\/media\/(football|football-day|beach-tennis|volleyball)\.jpg$/.exec(url.pathname);
      if (imageRoute) {
        method('GET');
        const bytes = await readFile(new URL(`../assets/demo/${imageRoute[1]}.jpg`, import.meta.url));
        response.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=3600' });
        response.end(bytes); return;
      }
      if (url.pathname === '/health') { method('GET'); send({ service: 'juppi-bff', status: 'ok', core: 'not-connected' }); return; }
      const match = /^\/api\/v1\/(web|mobile)(\/.*)?$/.exec(url.pathname);
      assert(match, 404, 'NOT_FOUND', 'Rota não encontrada.');
      const channel = match[1] as Channel;
      const path = match[2] ?? '/';
      if (request.method === 'OPTIONS') {
        assert(origin, 403, 'ORIGIN_REQUIRED', 'Informe uma origem autorizada.');
        response.writeHead(204, { 'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-CSRF-Token', 'Access-Control-Max-Age': '600' });
        response.end(); return;
      }
      const mutation = !['GET', 'HEAD'].includes(request.method ?? 'GET');
      if (channel === 'web' && mutation) assert(origin && config.webOrigins.includes(origin), 403, 'ORIGIN_REQUIRED', 'A origem da aplicação web é obrigatória.');
      if (path === '/auth/login') {
        method('POST');
        for (const [key, attempt] of loginAttempts) if (attempt.until <= now()) loginAttempts.delete(key);
        const key = request.socket.remoteAddress ?? 'unknown';
        const attempt = loginAttempts.get(key) ?? { count: 0, until: now() + 60000 };
        assert(attempt.count < 20, 429, 'TOO_MANY_ATTEMPTS', 'Muitas tentativas. Aguarde um minuto e tente novamente.');
        attempt.count++; loginAttempts.set(key, attempt);
        const body = validate.object(await readJson(request));
        const account = await gateway.authenticate({ email: validate.email(body.email), password: validate.password(body.password) });
        assert(account, 401, 'INVALID_CREDENTIALS', 'E-mail ou senha incorretos.');
        assert(channel === 'web' ? account.role === 'owner' || account.role === 'admin' : account.role !== 'admin', 403, 'CHANNEL_NOT_ALLOWED', channel === 'web' ? 'A área web é destinada a gestores e administradores. Use o aplicativo para a conta de atleta.' : 'A administração Juppi está disponível pelo painel web.');
        sessions.revoke(sessions.token(request, channel));
        const session = sessions.create(account, channel);
        if (channel === 'web') response.setHeader('Set-Cookie', cookie(request, session.token, config.sessionTtlMs / 1000));
        send(sessionData(session)); return;
      }
      if (path === '/venues') { method('GET'); send(await gateway.venues()); return; }
      const venueRoute = /^\/venues\/([^/]+)(\/slots)?$/.exec(path);
      if (venueRoute && request.method === 'GET') {
        const id = decodeURIComponent(venueRoute[1]);
        const venue = await gateway.venue(id);
        assert(venue.status === 'active', 404, 'VENUE_NOT_FOUND', 'Espaço não encontrado.');
        send(venueRoute[2] ? await gateway.slots(id, validate.date(url.searchParams.get('date')), validate.duration(url.searchParams.get('durationHours') ?? '1')) : venue); return;
      }
      const session = sessions.require(request, channel, mutation);
      const account = session.account;
      if (path === '/auth/session') { method('GET'); send(sessionData(session)); return; }
      if (path === '/auth/logout') {
        method('POST'); sessions.revoke(session.token);
        if (channel === 'web') response.setHeader('Set-Cookie', cookie(request, '', 0));
        send({ loggedOut: true }); return;
      }
      if (path === '/dashboard') { method('GET'); send(await gateway.dashboard(account, validate.date(url.searchParams.get('date') ?? localDate(new Date(now()))))); return; }
      if (path === '/owner/venues') { method('GET'); send(await gateway.ownerVenues(account)); return; }
      if (venueRoute && !venueRoute[2]) { method('PATCH'); send(await gateway.updateVenue(account, decodeURIComponent(venueRoute[1]), validate.venueUpdate(await readJson(request)))); return; }
      if (path === '/bookings') { method('GET'); send(await gateway.bookings(account)); return; }
      const bookingRoute = /^\/bookings\/([^/]+)(\/(cancel|review))?$/.exec(path);
      if (bookingRoute) {
        const id = decodeURIComponent(bookingRoute[1]);
        if (!bookingRoute[3]) { method('GET'); send(await gateway.booking(account, id)); return; }
        method('POST');
        if (bookingRoute[3] === 'cancel') { send(await gateway.cancel(account, id)); return; }
        const body = validate.object(await readJson(request));
        assert(typeof body.rating === 'number' && Number.isInteger(body.rating) && body.rating >= 1 && body.rating <= 5, 400, 'INVALID_RATING', 'A nota deve ser um número inteiro de 1 a 5.');
        const comment = body.comment === '' ? '' : validate.text(body.comment, 'um comentário', 1000);
        send(await gateway.review(account, id, body.rating, comment)); return;
      }
      if (path === '/booking-drafts') { method('POST'); send(await gateway.createDraft(account, validate.draft(await readJson(request))), 201); return; }
      const draftRoute = /^\/booking-drafts\/([^/]+)(\/(contact|confirm))?$/.exec(path);
      if (draftRoute) {
        const id = decodeURIComponent(draftRoute[1]);
        if (!draftRoute[3]) { method('GET'); send(await gateway.getDraft(account, id)); return; }
        if (draftRoute[3] === 'contact') { method('PATCH'); send(await gateway.setContact(account, id, validate.contact(await readJson(request)))); return; }
        method('POST'); send(await gateway.confirm(account, id, validate.payment(await readJson(request)))); return;
      }
      if (path === '/favorites') { method('GET'); send(await gateway.favorites(account)); return; }
      const favoriteRoute = /^\/favorites\/([^/]+)\/toggle$/.exec(path);
      if (favoriteRoute) { method('POST'); send(await gateway.toggleFavorite(account, decodeURIComponent(favoriteRoute[1]))); return; }
      if (path === '/admin/dashboard' || path === '/admin/venues' || path === '/admin/accounts') {
        method('GET'); const dashboard = await gateway.adminDashboard(account);
        send(path === '/admin/venues' ? dashboard.venues : path === '/admin/accounts' ? dashboard.accounts : dashboard); return;
      }
      const adminVenueRoute = /^\/admin\/venues\/([^/]+)\/status$/.exec(path);
      if (adminVenueRoute) {
        method('PATCH');
        assert(account.role === 'admin', 403, 'FORBIDDEN', 'Esta área é exclusiva da administração Juppi.');
        const body = validate.object(await readJson(request));
        assert(body.status === 'active' || body.status === 'inactive', 400, 'INVALID_INPUT', 'Informe active ou inactive.');
        send(await gateway.setVenueStatus(account, decodeURIComponent(adminVenueRoute[1]), body.status)); return;
      }
      throw new ApiError(404, 'NOT_FOUND', 'Rota não encontrada.');
    } catch (error) {
      const failure = error instanceof ApiError ? error : error instanceof URIError ? new ApiError(400, 'INVALID_PATH', 'O endereço solicitado é inválido.') : new ApiError(500, 'INTERNAL_ERROR', 'Não foi possível concluir a solicitação.');
      if (failure.status === 500) console.error(`[${meta.requestId}]`, error instanceof Error ? error.name : 'UnknownError');
      if (!response.headersSent) response.writeHead(failure.status, { 'Content-Type': 'application/json; charset=utf-8' });
      if (!response.writableEnded) response.end(JSON.stringify({ error: { code: failure.code, message: failure.message }, meta }));
    }
  });
  server.on('clientError', (_error, socket) => { if (socket.writable) socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n'); });
  return server;
}

export async function closeApp(server: ReturnType<typeof createApp>): Promise<void> {
  server.closeIdleConnections();
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
}
