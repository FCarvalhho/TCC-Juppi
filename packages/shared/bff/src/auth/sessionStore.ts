import { randomBytes, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import type { AuthAccount } from '../types/api.ts';
import { assert } from '../lib/errors.ts';

export type Channel = 'web' | 'mobile';
export type Session = { token: string; csrfToken: string; account: AuthAccount; channel: Channel; expiresAt: number };
export class SessionStore {
  private sessions = new Map<string, Session>();
  private ttlMs: number;
  private now: () => number;
  constructor(ttlMs: number, now: () => number = Date.now) { this.ttlMs = ttlMs; this.now = now; }
  private prune() {
    for (const [key, value] of this.sessions) if (value.expiresAt <= this.now()) this.sessions.delete(key);
  }
  create(account: AuthAccount, channel: Channel): Session {
    this.prune();
    assert(this.sessions.size < 1000, 503, 'SESSION_LIMIT', 'A demonstração atingiu o limite de sessões. Tente novamente mais tarde.');
    const token = randomBytes(32).toString('base64url');
    const session: Session = { token, csrfToken: randomBytes(32).toString('base64url'), account: structuredClone(account), channel, expiresAt: this.now() + this.ttlMs };
    this.sessions.set(token, session);
    return session;
  }
  token(request: IncomingMessage, channel: Channel): string | undefined {
    if (channel === 'mobile') return request.headers.authorization?.match(/^Bearer ([A-Za-z0-9_-]+)$/)?.[1];
    return request.headers.cookie?.split(';').map((item) => item.trim()).find((item) => item.startsWith('juppi_session='))?.slice('juppi_session='.length);
  }
  require(request: IncomingMessage, channel: Channel, mutation = false): Session {
    this.prune();
    const token = this.token(request, channel);
    const session = token ? this.sessions.get(token) : undefined;
    assert(session && session.channel === channel, 401, 'UNAUTHENTICATED', 'Sua sessão expirou. Entre novamente.');
    if (channel === 'web' && mutation) {
      const candidate = request.headers['x-csrf-token'];
      assert(typeof candidate === 'string' && Buffer.byteLength(candidate) === Buffer.byteLength(session.csrfToken) && timingSafeEqual(Buffer.from(candidate), Buffer.from(session.csrfToken)), 403, 'INVALID_CSRF', 'A sessão precisa ser atualizada. Entre novamente antes de continuar.');
    }
    return session;
  }
  revoke(token: string | undefined) { if (token) this.sessions.delete(token); }
}
