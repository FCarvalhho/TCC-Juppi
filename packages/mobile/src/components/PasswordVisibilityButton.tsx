import { useRef, useState } from 'react';
import { SymbolView } from 'expo-symbols';
import { Animated, Easing, Platform, Pressable, StyleSheet } from 'react-native';
import { useAppTheme } from '@/src/theme/AppThemeProvider';

const USE_NATIVE_DRIVER = Platform.OS !== 'web';

type PasswordTransition = {
  opacity: Animated.Value;
  scale: Animated.Value;
  translateY: Animated.Value;
  toggle: () => void;
};

export function useSharedPasswordTransition(onToggle: () => void): PasswordTransition {
  const [opacity] = useState(() => new Animated.Value(1));
  const [scale] = useState(() => new Animated.Value(1));
  const [translateY] = useState(() => new Animated.Value(0));
  const busy = useRef(false);
  return { opacity, scale, translateY, toggle: () => animateVisibility(opacity, scale, translateY, onToggle, busy) };
}

function animateVisibility(opacity: Animated.Value, scale: Animated.Value, translateY: Animated.Value, onToggle: () => void, busy: { current: boolean }) {
    if (busy.current) return;
    busy.current = true;
    Animated.parallel([
      Animated.timing(opacity, { toValue: 0, duration: 120, useNativeDriver: USE_NATIVE_DRIVER }),
      Animated.timing(scale, { toValue: 0.82, duration: 120, useNativeDriver: USE_NATIVE_DRIVER }),
      Animated.timing(translateY, { toValue: 9, duration: 150, easing: Easing.in(Easing.cubic), useNativeDriver: USE_NATIVE_DRIVER }),
    ]).start(({ finished }) => {
      if (!finished) { busy.current = false; return; }
      onToggle();
      translateY.setValue(-9);
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.spring(scale, { toValue: 1, damping: 10, stiffness: 220, useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(translateY, { toValue: 0, duration: 220, easing: Easing.out(Easing.back(1.2)), useNativeDriver: USE_NATIVE_DRIVER }),
      ]).start(() => { busy.current = false; });
    });
}

export function PasswordVisibilityButton({ visible, onToggle, transition, animated = true }: { visible: boolean; onToggle: () => void; transition?: PasswordTransition; animated?: boolean }) {
  const { colors } = useAppTheme();
  const local = useSharedPasswordTransition(onToggle);
  const active = transition ?? local;

  const symbol = <SymbolView name={{ ios: visible ? 'eye.slash' : 'eye', android: visible ? 'visibility_off' : 'visibility', web: visible ? 'visibility_off' : 'visibility' }} size={21} tintColor={colors.primary} />;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={visible ? 'Ocultar senha' : 'Mostrar senha'} hitSlop={10}
      onPress={animated ? active.toggle : onToggle} style={styles.button}>
      {animated ? <Animated.View style={{ opacity: active.opacity, transform: [{ scale: active.scale }, { translateY: active.translateY }] }}>{symbol}</Animated.View> : symbol}
    </Pressable>
  );
}

const styles = StyleSheet.create({ button: { width: 38, height: 44, alignItems: 'center', justifyContent: 'center' } });
