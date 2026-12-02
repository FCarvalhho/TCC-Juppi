import { type ReactNode } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '@/src/theme/AppThemeProvider';

export function BrandHeader({ actions, compact = false }: { actions?: ReactNode; compact?: boolean }) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.header, compact && styles.compactHeader]}>
      <Image accessibilityLabel="Logo Juppi" source={require('../../assets/images/juppi-logo.jpeg')}
        style={[styles.logo, compact && styles.compactLogo, { borderColor: colors.border }]} />
      <View style={styles.brand}>
        <Text numberOfLines={1} style={[styles.name, compact && styles.compactName, { color: colors.text }]}>juppi</Text>
        {!compact && <Text style={[styles.caption, { color: colors.textMuted }]}>esporte em movimento</Text>}
      </View>
      {actions}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 10 },
  compactHeader: { gap: 5 },
  logo: { width: 56, height: 56, borderRadius: 28, borderWidth: 2 },
  compactLogo: { width: 42, height: 42, borderRadius: 21 },
  brand: { flex: 1, minWidth: 0 },
  name: { fontSize: 25, fontWeight: '800', letterSpacing: -1 },
  compactName: { fontSize: 21 },
  caption: { fontSize: 10, fontWeight: '600' },
});
