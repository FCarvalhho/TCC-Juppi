import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { BrandHeader } from '@/src/components/BrandHeader';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { workspaceStyles as styles } from './workspaceStyles';

export function WorkspacePage({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  const { colors, mode } = useAppTheme();
  return <SafeAreaView edges={['top']} style={[styles.page, { backgroundColor: colors.background }]}>
    <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
      <View><BrandHeader /><Text style={[styles.eyebrow, { color: colors.primary }]}>ÁREA DO GESTOR</Text><Text accessibilityRole="header" style={[styles.title, { color: colors.text }]}>{title}</Text><Text style={[styles.subtitle, { color: colors.textMuted }]}>{subtitle}</Text></View>
      <View style={[styles.context, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}><Text style={[styles.contextText, { color: colors.textMuted }]}>Gestão de arenas · acompanhe os dados da sua conta.</Text></View>
      {children}
    </ScrollView>
  </SafeAreaView>;
}
