import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import type { ApiResult, Booking, BookingDraft, MobileSession, WebSession, Venue } from '../src/types/api.ts';
import { createApp, closeApp } from '../src/app.ts';
import { readConfig } from '../src/config.ts';

const ORIGIN = 'http://localhost:5173';
async function fixture(t: test.TestContext) {
  let timestamp = Date.parse('2026-11-28T12:00:00Z');
  const server = createApp({ config: readConfig({DATA_PROVIDER: 'mock'}), now: () => timestamp });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => closeApp(server));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  async function call<T>(path: string, options: RequestInit = {}) {
    const response = await fetch(`${base}${path}`, options);
    const result = await response.json() as ApiResult<T>;
    return { response, result, data: 'data' in result ? result.data : undefined };
  }
  async function login(role = 'owner', channel = 'web') {
    const emails: Record<string, string> = { owner: 'anfitriao@juppi.demo', athlete: 'atleta@juppi.demo', admin: 'admin@juppi.demo', other: 'outro-gestor@juppi.demo' };
    const { response, data } = await call<WebSession & MobileSession>(`/api/v1/${channel}/auth/login`, { method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: emails[role], password: 'Juppi123' }) });
    assert.equal(response.status, 200);
    assert.ok(data);
    const cookie = response.headers.get('set-cookie')?.split(';')[0] ?? '';
    const headers: Record<string, string> = channel === 'web' ? { Cookie: cookie, Origin: ORIGIN, 'X-CSRF-Token': data.csrfToken, 'Content-Type': 'application/json' } : { Authorization: `Bearer ${data.accessToken}`, 'Content-Type': 'application/json' };
    return { data, cookie, headers, response };
  }
  return { call, login, advance: (ms: number) => { timestamp += ms; } };
}
const input = { venueId: 'arena-jardins', date: '2026-11-29', time: '10:00', durationHours: 2, sport: 'futebol' };

test('web usa cookie HttpOnly e CSRF; o token de acesso não aparece no JSON', async (t) => {
  const { call, login } = await fixture(t);
  const owner = await login();
  assert.match(owner.response.headers.get('set-cookie')!, /HttpOnly/);
  assert.match(owner.response.headers.get('set-cookie')!, /SameSite=Lax/);
  assert.match(owner.response.headers.get('set-cookie')!, /Path=\/api\/v1\/web/);
  assert.equal(owner.data.accessToken, undefined);
  const restored = await call<WebSession>('/api/v1/web/auth/session', { headers: { Cookie: owner.cookie } });
  assert.equal(restored.data?.account.role, 'owner');
  const blocked = await call('/api/v1/web/venues/arena-jardins', { method: 'PATCH', headers: { Cookie: owner.cookie, Origin: ORIGIN, 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Nova arena', pricePerHour: 130 }) });
  assert.equal(blocked.response.status, 403);
  const malformedCsrf = await call('/api/v1/web/auth/logout', { method: 'POST', headers: { ...owner.headers, 'X-CSRF-Token': 'é'.repeat(43) } });
  assert.equal(malformedCsrf.response.status, 403);
});

test('mobile usa Bearer e as sessões não atravessam os canais', async (t) => {
  const { call, login } = await fixture(t);
  const athlete = await login('athlete', 'mobile');
  assert.ok(athlete.data.accessToken);
  assert.equal(athlete.response.headers.get('set-cookie'), null);
  assert.equal((await call('/api/v1/mobile/bookings', { headers: athlete.headers })).response.status, 200);
  assert.equal((await call('/api/v1/web/auth/session', { headers: athlete.headers })).response.status, 401);
  const owner = await login();
  assert.equal((await call('/api/v1/mobile/bookings', { headers: { Cookie: owner.cookie } })).response.status, 401);
});

test('gestores só consultam e alteram seus próprios dados', async (t) => {
  const { call, login } = await fixture(t);
  const owner = await login();
  assert.equal((await call('/api/v1/web/admin/dashboard', { headers: owner.headers })).response.status, 403);
  const venues = await call<Venue[]>('/api/v1/web/owner/venues', { headers: owner.headers });
  assert.equal(venues.data?.length, 3);
  assert.ok(venues.data?.every((venue) => venue.id !== 'complexo-ibirapuera'));
  const bookings = await call<Booking[]>('/api/v1/web/bookings', { headers: owner.headers });
  assert.ok(bookings.data?.every((booking) => booking.venueId !== 'complexo-ibirapuera'));
  assert.equal((await call('/api/v1/web/bookings/booking-seed-6', { headers: owner.headers })).response.status, 404);
  assert.equal((await call('/api/v1/web/venues/complexo-ibirapuera', { method: 'PATCH', headers: owner.headers, body: JSON.stringify({ name: 'Indevido', pricePerHour: 1 }) })).response.status, 403);
});

test('administrador controla catálogo e não expõe senhas nas contas', async (t) => {
  const { call, login } = await fixture(t);
  const admin = await login('admin');
  const accounts = await call('/api/v1/web/admin/accounts', { headers: admin.headers });
  assert.equal(accounts.response.status, 200);
  assert.doesNotMatch(JSON.stringify(accounts.result), /password|Juppi123|accessToken/);
  const deactivated = await call<Venue>('/api/v1/web/admin/venues/arena-jardins/status', { method: 'PATCH', headers: admin.headers, body: JSON.stringify({ status: 'inactive' }) });
  assert.equal(deactivated.data?.status, 'inactive');
  assert.ok((await call<Venue[]>('/api/v1/mobile/venues')).data?.every((venue) => venue.id !== 'arena-jardins'));
  assert.equal((await call('/api/v1/mobile/venues/arena-jardins')).response.status, 404);
  const owner = await login();
  assert.equal((await call<Booking>('/api/v1/web/bookings/booking-seed-1', { headers: owner.headers })).data?.status, 'confirmed');
  assert.equal((await call('/api/v1/web/admin/venues/arena-jardins/status', { method: 'PATCH', headers: owner.headers, body: JSON.stringify({ status: 'active' }) })).response.status, 403);
});

test('reserva recalcula o preço, bloqueia conflitos e permite repetir a confirmação', async (t) => {
  const { call, login } = await fixture(t);
  const athlete = await login('athlete', 'mobile');
  const draft = await call<BookingDraft>('/api/v1/mobile/booking-drafts', { method: 'POST', headers: athlete.headers, body: JSON.stringify({ ...input, pricePerHour: 0.01, total: 0, venueName: 'Forjado' }) });
  assert.equal(draft.response.status, 201);
  assert.equal(draft.data?.total, 240);
  assert.equal(draft.data?.venueName, 'Arena Jardins');
  const duplicate = await call('/api/v1/mobile/booking-drafts', { method: 'POST', headers: athlete.headers, body: JSON.stringify({ ...input, time: '11:00', durationHours: 1 }) });
  assert.equal(duplicate.response.status, 409);
  const id = draft.data!.id;
  assert.equal((await call(`/api/v1/mobile/booking-drafts/${id}/confirm`, { method: 'POST', headers: athlete.headers, body: JSON.stringify({ paymentMethod: 'pix' }) })).response.status, 400);
  await call(`/api/v1/mobile/booking-drafts/${id}/contact`, { method: 'PATCH', headers: athlete.headers, body: JSON.stringify({ name: 'Atleta Demo', email: 'atleta@juppi.demo' }) });
  const confirm = () => call<Booking>(`/api/v1/mobile/booking-drafts/${id}/confirm`, { method: 'POST', headers: athlete.headers, body: JSON.stringify({ paymentMethod: 'pix' }) });
  const booking = await confirm();
  assert.equal(booking.data?.status, 'confirmed');
  assert.equal((await confirm()).data?.id, booking.data?.id);
  const cancel = await call<Booking>(`/api/v1/mobile/bookings/${booking.data!.id}/cancel`, { method: 'POST', headers: athlete.headers });
  assert.equal(cancel.data?.status, 'cancelled');
  assert.ok((await call<string[]>('/api/v1/mobile/venues/arena-jardins/slots?date=2026-11-29&durationHours=2')).data?.includes('10:00'));
});

test('rascunhos expiram em 15 minutos e liberam o horário', async (t) => {
  const { call, login, advance } = await fixture(t);
  const athlete = await login('athlete', 'mobile');
  const draft = await call<BookingDraft>('/api/v1/mobile/booking-drafts', { method: 'POST', headers: athlete.headers, body: JSON.stringify(input) });
  advance(15 * 60 * 1000);
  assert.equal((await call(`/api/v1/mobile/booking-drafts/${draft.data!.id}`, { headers: athlete.headers })).response.status, 404);
  assert.ok((await call<string[]>('/api/v1/mobile/venues/arena-jardins/slots?date=2026-11-29&durationHours=2')).data?.includes('10:00'));
});

test('requisições concorrentes não reservam o mesmo horário na demonstração', async (t) => {
  const { call, login } = await fixture(t);
  const athlete = await login('athlete', 'mobile');
  const reserve = () => call('/api/v1/mobile/booking-drafts', { method: 'POST', headers: athlete.headers, body: JSON.stringify(input) });
  const results = await Promise.all([reserve(), reserve()]);
  assert.deepEqual(results.map((entry) => entry.response.status).sort(), [201, 409]);
});

test('edição do preço não altera reservas existentes; novas seleções usam o novo valor', async (t) => {
  const { call, login } = await fixture(t);
  const owner = await login();
  await call('/api/v1/web/venues/arena-jardins', { method: 'PATCH', headers: owner.headers, body: JSON.stringify({ name: 'Arena Renovada', pricePerHour: 155 }) });
  assert.equal((await call<Booking>('/api/v1/web/bookings/booking-seed-1', { headers: owner.headers })).data?.total, 120);
  const athlete = await login('athlete', 'mobile');
  const draft = await call<BookingDraft>('/api/v1/mobile/booking-drafts', { method: 'POST', headers: athlete.headers, body: JSON.stringify(input) });
  assert.equal(draft.data?.total, 310);
  assert.equal(draft.data?.venueName, 'Arena Renovada');
});

test('valida datas, durações, JSON, origem e tamanho do corpo', async (t) => {
  const { call } = await fixture(t);
  for (const query of ['date=2026-02-30&durationHours=1', 'date=2026-11-29&durationHours=0', 'date=2026-11-29&durationHours=abc']) assert.equal((await call(`/api/v1/mobile/venues/arena-jardins/slots?${query}`)).response.status, 400);
  assert.equal((await call('/api/v1/mobile/venues/%E0%A4%A')).response.status, 400);
  const headers = { Origin: ORIGIN, 'Content-Type': 'application/json' };
  assert.equal((await call('/api/v1/web/auth/login', { method: 'POST', headers, body: '{' })).response.status, 400);
  assert.equal((await call('/api/v1/web/auth/login', { method: 'POST', headers, body: JSON.stringify({ data: 'a'.repeat(34000) }) })).response.status, 413);
  assert.equal((await call('/api/v1/web/auth/login', { method: 'POST', headers: { ...headers, Origin: 'https://evil.example' }, body: '{}' })).response.status, 403);
  assert.equal((await call('/api/v1/web/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })).response.status, 403);
});

test('perfis não autorizados para o canal e credenciais incorretas são recusados', async (t) => {
  const { call } = await fixture(t);
  async function attempt(channel: string, email: string, password = 'Juppi123') {
    return call(`/api/v1/${channel}/auth/login`, { method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
  }
  assert.equal((await attempt('web', 'atleta@juppi.demo')).response.status, 403);
  assert.equal((await attempt('mobile', 'admin@juppi.demo')).response.status, 403);
  assert.equal((await attempt('web', 'anfitriao@juppi.demo', 'errada')).response.status, 401);
  assert.equal((await attempt('web', 'anfitriao@juppi.demo', 'Juppi123 ')).response.status, 401);
});

test('logout revoga a sessão e favoritos ficam isolados por conta', async (t) => {
  const { call, login } = await fixture(t);
  const athlete = await login('athlete', 'mobile');
  await call('/api/v1/mobile/favorites/arena-jardins/toggle', { method: 'POST', headers: athlete.headers });
  assert.deepEqual((await call('/api/v1/mobile/favorites', { headers: athlete.headers })).data, ['arena-jardins']);
  const owner = await login('owner', 'mobile');
  assert.deepEqual((await call('/api/v1/mobile/favorites', { headers: owner.headers })).data, []);
  await call('/api/v1/mobile/auth/logout', { method: 'POST', headers: athlete.headers });
  assert.equal((await call('/api/v1/mobile/bookings', { headers: athlete.headers })).response.status, 401);
  const web = await login();
  const logout = await call('/api/v1/web/auth/logout', { method: 'POST', headers: web.headers });
  assert.match(logout.response.headers.get('set-cookie')!, /Max-Age=0/);
  assert.equal((await call('/api/v1/web/auth/session', { headers: { Cookie: web.cookie } })).response.status, 401);
});

test('sessão expira e a configuração recusa demonstração em produção', async (t) => {
  const { call, login, advance } = await fixture(t);
  const owner = await login();
  advance(8 * 60 * 60 * 1000);
  assert.equal((await call('/api/v1/web/auth/session', { headers: owner.headers })).response.status, 401);
  assert.throws(() => readConfig({ NODE_ENV: 'production', DATA_PROVIDER: 'mock' }), /produção/);
  assert.throws(() => readConfig({ DATA_PROVIDER: 'backend' }), /DATA_PROVIDER/);
  assert.throws(() => readConfig({ BFF_PORT: '0' }), /porta/);
});
