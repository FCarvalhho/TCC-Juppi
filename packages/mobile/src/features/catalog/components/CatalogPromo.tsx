import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '@/src/theme/AppThemeProvider';

export function CatalogPromo({ onExplore }: { onExplore: () => void }) {
  const { colors } = useAppTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel="Explorar espaços de futebol" onPress={onExplore}
    style={({ pressed }) => [styles.banner, { backgroundColor: colors.primary, opacity: pressed ? 0.88 : 1 }]}>
    <View style={styles.copy}>
      <Text style={[styles.kicker, { color: colors.background }]}>JUPPI EM MOVIMENTO</Text>
      <Text style={[styles.title, { color: colors.background }]}>Reserve. Jogue. Repita.</Text>
      <Text style={[styles.link, { color: colors.background }]}>Explorar futebol  →</Text>
    </View>
    <Image source={require('../../../../assets/images/catalog/football-day.jpg')} resizeMode="cover"
      accessibilityLabel="Campo de futebol ilustrativo" style={styles.image} />
  </Pressable>;
}

const styles = StyleSheet.create({
  banner: { minHeight: 150, borderRadius: 22, overflow: 'hidden', flexDirection: 'row', marginTop: 26 },
  copy: { flex: 1, justifyContent: 'center', padding: 18, zIndex: 1 },
  kicker: { fontSize: 10, fontWeight: '900', letterSpacing: 1.1 },
  title: { fontSize: 20, fontWeight: '900', lineHeight: 24, marginTop: 8 },
  link: { fontSize: 12, fontWeight: '800', marginTop: 13 },
  image: { width: '42%', height: '100%' },
});
