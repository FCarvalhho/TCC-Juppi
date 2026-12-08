import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { useAppTheme } from '@/src/theme/AppThemeProvider';

type Props = { label: string; onPress: () => void; disabled?: boolean; loading?: boolean; secondary?: boolean };

export function PrimaryButton({ label, onPress, disabled = false, loading = false, secondary = false }: Props) {
  const { colors } = useAppTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled || loading} onPress={onPress}
    style={({ pressed }) => [styles.button, { backgroundColor: secondary ? colors.surface : colors.primary, borderColor: colors.primary, opacity: disabled || loading ? 0.55 : pressed ? 0.82 : 1 }]}>
    {loading ? <ActivityIndicator color={secondary ? colors.primary : colors.background} />
      : <Text style={[styles.label, { color: secondary ? colors.primary : colors.background }]}>{label}</Text>}
  </Pressable>;
}

const styles = StyleSheet.create({
  button: { minHeight: 52, borderWidth: 1, borderRadius: 15, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  label: { fontSize: 15, fontWeight: '800', textAlign: 'center' },
});
