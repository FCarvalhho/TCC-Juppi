import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { BrandHeader } from './BrandHeader';

type SecondaryScreenProps = {
  title: string;
  message: string;
};

export function SecondaryScreen({ title, message }: SecondaryScreenProps) {
  const router = useRouter();
  const { colors, mode } = useAppTheme();

  return <SafeAreaView edges={['top']} style={[styles.container, { backgroundColor: colors.background }]}>
    <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
    <ScrollView contentContainerStyle={styles.content}>
      <BrandHeader compact />
      <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={() => router.back()}
        style={[styles.back, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} size={20} tintColor={colors.primary} />
        <Text style={[styles.backLabel, { color: colors.primary }]}>Voltar</Text>
      </Pressable>
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.message, { color: colors.textMuted }]}>{message}</Text>
      </View>
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 32 },
  back: { alignSelf: 'flex-start', minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 13, borderWidth: 1, borderRadius: 14, marginTop: 20 },
  backLabel: { fontSize: 14, fontWeight: '700' },
  title: { fontSize: 28, fontWeight: '800', marginTop: 28, marginBottom: 20 },
  card: { borderWidth: 1, borderRadius: 18, padding: 24, minHeight: 120, justifyContent: 'center' },
  message: { fontSize: 15, lineHeight: 23 },
});
