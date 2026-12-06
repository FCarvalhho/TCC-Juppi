import type { TokenStore } from './tokenStore';

// No navegador, o JWT não é persistido em localStorage ou sessionStorage.
// A sessão web persistente dependerá de cookie HttpOnly emitido pelo BFF.
let accessToken: string | null = null;

export const secureTokenStore: TokenStore = {
  async get() { return accessToken; },
  async set(token) { accessToken = token; },
  async clear() { accessToken = null; },
};
