import { StyleSheet, Text, View, useColorScheme } from 'react-native';
import { DARK_COLORS, LIGHT_COLORS } from '@/src/theme/palette';

export function PlaceholderScreen({ title }: { title: string }) {
  const colors = useColorScheme() === 'dark' ? DARK_COLORS : LIGHT_COLORS;
  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.caption, { color: colors.textMuted }]}>Tela em preparação</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { fontSize: 24, fontWeight: '700' },
  caption: { fontSize: 14, marginTop: 8 },
});
