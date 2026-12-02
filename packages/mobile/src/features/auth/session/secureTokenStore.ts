import * as SecureStore from 'expo-secure-store';
import type { TokenStore } from './tokenStore';

const ACCESS_TOKEN_KEY = 'juppi.accessToken';

export const secureTokenStore: TokenStore = {
  get: () => SecureStore.getItemAsync(ACCESS_TOKEN_KEY),
  set: (token) => SecureStore.setItemAsync(ACCESS_TOKEN_KEY, token),
  clear: () => SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
};
