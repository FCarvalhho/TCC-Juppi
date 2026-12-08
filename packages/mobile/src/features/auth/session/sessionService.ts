import { secureTokenStore } from './secureTokenStore';

export const sessionService = {
  getAccessToken: () => secureTokenStore.get(),
  async saveAccessToken(token: string) {
    if (!token.trim()) throw new Error('Token de acesso vazio.');
    await secureTokenStore.set(token);
  },
  clear: () => secureTokenStore.clear(),
};
