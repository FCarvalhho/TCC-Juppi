import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, useColorScheme } from 'react-native';
import { DARK_COLORS, LIGHT_COLORS } from './palette';
import { themePreferenceStore } from './themePreferenceStore';

type ThemeMode = 'light' | 'dark';
export type ThemePreference = 'auto' | ThemeMode;
type AppTheme = {
  mode: ThemeMode;
  preference: ThemePreference;
  setPreference: (value: ThemePreference) => void;
  colors: typeof DARK_COLORS | typeof LIGHT_COLORS;
  transitionOpacity: Animated.Value;
};

const ThemeContext = createContext<AppTheme | null>(null);

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [preference, setStoredPreference] = useState<ThemePreference>('auto');
  const [transitionOpacity] = useState(() => new Animated.Value(1));
  const mode: ThemeMode = preference === 'auto' ? systemScheme === 'dark' ? 'dark' : 'light' : preference;
  const previousMode = useRef(mode);

  useEffect(() => { let active = true; void themePreferenceStore.get().then(saved => {
    if (active && (saved === 'auto' || saved === 'light' || saved === 'dark')) setStoredPreference(saved);
  }).catch(() => {}); return () => { active = false; }; }, []);
  function setPreference(value: ThemePreference) {
    setStoredPreference(value);
    void themePreferenceStore.set(value).catch(() => {});
  }

  useEffect(() => {
    if (previousMode.current === mode) return;
    previousMode.current = mode;
    transitionOpacity.setValue(0.82);
    const animation = Animated.timing(transitionOpacity, {
      toValue: 1,
      duration: 260,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [mode, transitionOpacity]);

  const value = useMemo<AppTheme>(() => ({
    mode,
    preference,
    setPreference,
    colors: mode === 'dark' ? DARK_COLORS : LIGHT_COLORS,
    transitionOpacity,
  }), [mode, preference, transitionOpacity]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme() {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useAppTheme requer AppThemeProvider.');
  return theme;
}
