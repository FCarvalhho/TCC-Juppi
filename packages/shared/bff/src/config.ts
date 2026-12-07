import { assert } from './lib/errors.ts';

export type Config = { host: string; port: number; webOrigins: string[]; sessionTtlMs: number; provider?: 'mock' | 'http'; backendUrl?: string; secureCookies?: boolean };
export function readConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const provider = env.DATA_PROVIDER ?? 'http';
  assert(provider === 'mock' || provider === 'http', 500, 'INVALID_CONFIG', 'DATA_PROVIDER deve ser http ou mock.');
  assert(env.NODE_ENV !== 'production' || provider !== 'mock', 500, 'DEMO_ONLY', 'Demonstração não pode ser executada em produção.');
  const backendUrl = env.BACKEND_URL ?? 'http://127.0.0.1:8081';
  const backend = new URL(backendUrl);
  assert(['http:', 'https:'].includes(backend.protocol) && !backend.username && !backend.password && backend.pathname === '/' && !backend.search && !backend.hash, 500, 'INVALID_CONFIG', 'BACKEND_URL deve conter apenas a origem da API.');
  const port = Number(env.BFF_PORT ?? '3333');
  assert(Number.isInteger(port) && port > 0 && port <= 65535, 500, 'INVALID_CONFIG', 'BFF_PORT deve ser uma porta válida.');
  const webOrigins = (env.WEB_ORIGINS ?? 'http://localhost:5173,http://127.0.0.1:5173,http://localhost:8082,http://127.0.0.1:8082,http://localhost:8083,http://127.0.0.1:8083').split(',').map((value) => value.trim()).filter(Boolean);
  assert(webOrigins.length > 0 && webOrigins.every((value) => {
    try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) && url.origin === value; }
    catch { return false; }
  }), 500, 'INVALID_CONFIG', 'WEB_ORIGINS deve conter origens HTTP/HTTPS explícitas.');
  return { host: env.BFF_HOST ?? '0.0.0.0', port, webOrigins, sessionTtlMs: 8 * 60 * 60 * 1000, provider, backendUrl, secureCookies: env.NODE_ENV === 'production' || env.COOKIE_SECURE === 'true' };
}
