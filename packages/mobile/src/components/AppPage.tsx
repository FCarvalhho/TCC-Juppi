import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { StatusBar } from 'expo-status-bar';
import { type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppTheme } from '@/src/theme/AppThemeProvider';

type Props = { title: string; children: ReactNode; footer?: ReactNode; subtitle?: string };

export function AppPage({ title, children, footer, subtitle }: Props) {
  const router = useRouter();
  const { colors, mode } = useAppTheme();

  return <SafeAreaView edges={['top', 'bottom']} style={[styles.page, { backgroundColor: colors.background }]}>
    <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
    <View style={[styles.header, { borderBottomColor: colors.border }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={() => router.back()} style={styles.back}>
        <SymbolView name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }} size={23} tintColor={colors.text} />
      </Pressable>
      <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>{title}</Text>
      <View style={styles.headerSpacer} />
    </View>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
      {!!subtitle && <Text style={[styles.subtitle, { color: colors.textMuted }]}>{subtitle}</Text>}
      {children}
    </ScrollView>
    {!!footer && <View style={[styles.footer, { backgroundColor: colors.background, borderTopColor: colors.border }]}>{footer}</View>}
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  header: { minHeight: 56, borderBottomWidth: 1, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center' },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '800' },
  headerSpacer: { width: 44 },
  content: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 32, flexGrow: 1 },
  subtitle: { fontSize: 14, lineHeight: 21, marginBottom: 20 },
  footer: { borderTopWidth: 1, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 8 },
});
