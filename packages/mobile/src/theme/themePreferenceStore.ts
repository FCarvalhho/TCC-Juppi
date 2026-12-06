import * as SecureStore from 'expo-secure-store';

const KEY = 'juppi.theme.preference';
export const themePreferenceStore = {
  get: () => SecureStore.getItemAsync(KEY),
  set: (value: string) => SecureStore.setItemAsync(KEY, value),
};
