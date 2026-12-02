import { Pressable, Text } from 'react-native';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { workspaceStyles as styles } from './workspaceStyles';

export function WorkspaceChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const { colors } = useAppTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }} onPress={onPress}
    style={[styles.chip, { borderColor: selected ? colors.primary : colors.border, backgroundColor: selected ? colors.primary : colors.surface }]}>
    <Text style={[styles.chipText, { color: selected ? colors.background : colors.text }]}>{label}</Text>
  </Pressable>;
}
