const KEY = 'juppi.theme.preference';
export const themePreferenceStore = {
  get: async () => typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY),
  set: async (value: string) => { if (typeof localStorage !== 'undefined') localStorage.setItem(KEY, value); },
};
