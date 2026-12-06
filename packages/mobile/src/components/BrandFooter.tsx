import { StyleSheet, Text } from 'react-native';
import { useAppTheme } from '@/src/theme/AppThemeProvider';

export function BrandFooter() {
  const { colors } = useAppTheme();
  return <Text style={[styles.footer, { color: colors.textMuted }]}>Ao continuar, você concorda com os Termos de Uso e a Política de Privacidade.</Text>;
}

const styles = StyleSheet.create({
  footer: { fontSize: 11, lineHeight: 17, textAlign: 'center', marginTop: 30, paddingBottom: 18 },
});
