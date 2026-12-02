import { ActivityIndicator, Text, View } from 'react-native';
import { PrimaryButton } from '@/src/components/PrimaryButton';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { workspaceStyles as styles } from './workspaceStyles';

export function WorkspaceState({ loading, error, onRetry }: { loading: boolean; error: string; onRetry: () => void }) {
  const { colors } = useAppTheme();
  if (!loading && !error) return null;
  return <View style={styles.state}>{loading ? <><ActivityIndicator color={colors.primary} /><Text accessibilityLiveRegion="polite" style={[styles.body, { color: colors.textMuted }]}>Carregando sua gestão…</Text></> : <><Text accessibilityRole="alert" style={[styles.body, { color: colors.error }]}>{error}</Text><PrimaryButton label="Tentar novamente" onPress={onRetry} /></>}</View>;
}
