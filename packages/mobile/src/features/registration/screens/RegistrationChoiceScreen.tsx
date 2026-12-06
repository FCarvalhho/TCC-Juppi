import { useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import { Animated, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandFooter } from '@/src/components/BrandFooter';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import type { Palette } from '@/src/theme/palette';
import { RegistrationForm } from './RegistrationForm';
import type { RegistrationService, UserRole } from '../types/registration';

export function RegistrationChoiceScreen({ service }: { service: RegistrationService }) {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const wide = width >= 760;
  const { colors, mode, transitionOpacity } = useAppTheme();
  const [expanded, setExpanded] = useState<UserRole | null>(null);
  const scrollRef = useRef<ScrollView>(null);
  const scrollPosition = useRef(0);

  function centerField(field: TextInput | null) {
    if (!field) return;
    field.measureInWindow((_fieldX, fieldY, _fieldWidth, fieldHeight) => {
      scrollRef.current?.scrollTo({ y: Math.max(0, scrollPosition.current + fieldY + fieldHeight / 2 - height / 2), animated: true });
    });
  }

  function toggle(role: UserRole) {
    setExpanded((current) => current === role ? null : role);
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.safeArea, { backgroundColor: colors.surface }]}>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <Animated.View style={[styles.flex, { opacity: transitionOpacity }]}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
          <ScrollView ref={scrollRef} contentContainerStyle={[styles.content, wide && styles.contentWide]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
            onScroll={event => { scrollPosition.current = event.nativeEvent.contentOffset.y; }} scrollEventThrottle={16}>
          <View style={styles.topBar}>
            <Pressable accessibilityRole="button" accessibilityLabel="Voltar para o login" onPress={() => router.replace('/')}
              hitSlop={10} style={styles.backButton}>
              <SymbolView name={{ ios: 'arrow.left', android: 'arrow_back', web: 'arrow_back' }} size={22} tintColor={colors.text} />
            </Pressable>
            <Text style={[styles.brand, { color: colors.text }]}>juppi</Text>
          </View>

          <View style={[styles.main, wide && styles.mainWide]}>
          <View style={[styles.intro, wide && styles.introWide]}>
            <Text style={[styles.eyebrow, { color: colors.primary }]}>BEM-VINDO AO JUPPI</Text>
            <Text style={[styles.title, { color: colors.text }]}>Seu próximo jogo começa aqui.</Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>Escolha seu perfil para criar uma conta em poucos passos.</Text>
          </View>

          <View style={[styles.options, wide && !expanded && styles.optionsWide]}>
            <View style={[styles.optionGroup, wide && !expanded && styles.optionGroupWide]}>
              <RegistrationOption role="athlete" title="Quero jogar" description="Encontre quadras, organize seus jogos e acompanhe suas reservas."
                expanded={expanded === 'athlete'} onPress={() => toggle('athlete')} colors={colors} />
              {expanded === 'athlete' && <RegistrationForm role="athlete" service={service} onFieldError={centerField} />}
            </View>
            <View style={styles.optionGroup}>
              <RegistrationOption role="owner" title="Quero divulgar meu espaço" description="Gerencie sua arena e receba reservas de novos atletas."
                expanded={expanded === 'owner'} onPress={() => toggle('owner')} colors={colors} />
              {expanded === 'owner' && <RegistrationForm role="owner" service={service} onFieldError={centerField} />}
            </View>
          </View>
          {!expanded && <Text style={[styles.hint, { color: colors.textMuted }]}>Você pode escolher o perfil que combina com você. Toque em uma opção para continuar.</Text>}
          </View>

          <View style={styles.bottom}>
            <View style={styles.signInRow}>
              <Text style={[styles.signInPrompt, { color: colors.textMuted }]}>Já tem uma conta?</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Entrar na conta" onPress={() => router.replace('/')} hitSlop={8}>
                <Text style={[styles.signInLink, { color: colors.primary }]}>Entrar</Text>
              </Pressable>
            </View>
            <BrandFooter />
          </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Animated.View>
    </SafeAreaView>
  );
}

type OptionProps = {
  role: UserRole;
  title: string;
  description: string;
  expanded: boolean;
  onPress: () => void;
  colors: Palette;
};

function RegistrationOption({ role, title, description, expanded, onPress, colors }: OptionProps) {
  const icon = role === 'athlete'
    ? { ios: 'figure.run', android: 'directions_run', web: 'directions_run' } as const
    : { ios: 'building.2', android: 'storefront', web: 'storefront' } as const;

  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ expanded }}
      onPress={onPress} testID={`registration-option-${role}`}
      style={({ pressed }) => [styles.option, {
        backgroundColor: pressed || expanded ? colors.surfaceMuted : colors.surface,
        borderColor: expanded ? colors.primary : colors.border,
      }]}>
      <View style={[styles.optionIcon, { backgroundColor: expanded ? colors.primary : colors.surfaceMuted }]}>
        <SymbolView name={icon} size={27} tintColor={expanded ? colors.surface : colors.primary} />
      </View>
      <View style={styles.optionCopy}>
        <Text style={[styles.optionTitle, { color: colors.text }]}>{title}</Text>
        <Text style={[styles.optionDescription, { color: colors.textMuted }]}>{description}</Text>
      </View>
      <SymbolView name={{ ios: expanded ? 'chevron.up' : 'chevron.down', android: expanded ? 'expand_less' : 'expand_more', web: expanded ? 'expand_less' : 'expand_more' }}
        size={21} tintColor={colors.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  flex: { flex: 1 },
  content: { flexGrow: 1, alignSelf: 'center', width: '100%', maxWidth: 600, paddingHorizontal: 22, paddingBottom: 28 },
  contentWide: { maxWidth: 1020, paddingHorizontal: 42 },
  main: { flexGrow: 1, justifyContent: 'center', paddingVertical: 30 },
  mainWide: { paddingVertical: 42 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 13 },
  backButton: { width: 44, height: 44, alignItems: 'flex-start', justifyContent: 'center' },
  brand: { fontSize: 21, fontWeight: '800', letterSpacing: -1 },
  intro: { marginBottom: 28 },
  introWide: { alignItems: 'center', marginBottom: 42 },
  eyebrow: { fontSize: 11, fontWeight: '800', letterSpacing: 1.2, marginBottom: 13 },
  title: { fontSize: 34, lineHeight: 41, fontWeight: '900', letterSpacing: -1.2 },
  subtitle: { fontSize: 15, lineHeight: 23, marginTop: 9 },
  options: { gap: 16 },
  optionsWide: { flexDirection: 'row', alignItems: 'stretch' },
  optionGroup: { minWidth: 0 },
  optionGroupWide: { flex: 1 },
  hint: { fontSize: 12, lineHeight: 19, marginTop: 20, textAlign: 'center' },
  option: { minHeight: 114, paddingHorizontal: 20, paddingVertical: 18, borderWidth: 1, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 16 },
  optionIcon: { width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  optionCopy: { flex: 1 },
  optionTitle: { fontSize: 17, fontWeight: '800', marginBottom: 6 },
  optionDescription: { fontSize: 13, lineHeight: 19 },
  bottom: { paddingTop: 20 },
  signInRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  signInPrompt: { fontSize: 13 },
  signInLink: { fontSize: 13, fontWeight: '800' },
});
