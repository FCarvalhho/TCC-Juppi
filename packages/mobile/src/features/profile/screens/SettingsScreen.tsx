import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AppPage } from '@/src/components/AppPage';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { useAuthSession } from '../../auth/session/AuthSessionProvider';
import { api } from '../../live/api';

export function SettingsScreen() {
  const router = useRouter();
  const { account, selectRole } = useAuthSession();
  const { colors, preference, setPreference } = useAppTheme();
  const [hasBothProfiles, setHasBothProfiles] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [error, setError] = useState('');
  useFocusEffect(useCallback(() => {
    let active = true;
    void api.session().then(profile => {
      if (active) setHasBothProfiles(!!profile.papeis?.includes('ATLETA') && !!profile.papeis?.includes('PROPRIETARIO'));
    }).catch(() => { if (active) setHasBothProfiles(false); });
    return () => { active = false; };
  }, []));

  async function switchProfile() {
    if (switching || !account) return;
    setSwitching(true); setError('');
    try {
      const next = account.role === 'athlete' ? 'owner' : 'athlete';
      await selectRole(next);
      router.replace(next === 'owner' ? '/manager' : '/(tabs)');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível trocar o perfil.');
      setSwitching(false);
    }
  }

  const open = (section: 'edit' | 'profiles') => router.push({ pathname: '/account/[section]', params: { section } });
  return <AppPage title="Configurações" subtitle="Organize sua conta e escolha como usar o Juppi.">
    <View style={[styles.account, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.avatar, { backgroundColor: colors.surfaceMuted }]}>
        <SymbolView name={{ ios: 'person.fill', android: 'person', web: 'person' }} size={26} tintColor={colors.primary} />
      </View>
      <View style={styles.accountText}>
        <Text style={[styles.accountName, { color: colors.text }]} numberOfLines={1}>{account?.name ?? 'Minha conta'}</Text>
        <Text style={[styles.detail, { color: colors.textMuted }]} numberOfLines={1}>{account?.email}</Text>
        <Text style={[styles.detail, { color: colors.textMuted }]}>{account?.role === 'owner' ? 'Perfil de gestor' : 'Perfil de atleta'}</Text>
      </View>
    </View>

    <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>CONTA</Text>
    <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Pressable accessibilityRole="button" onPress={() => open('edit')} style={styles.row}>
        <SymbolView name={{ ios: 'pencil', android: 'edit', web: 'edit' }} size={22} tintColor={colors.primary} />
        <View style={styles.rowText}><Text style={[styles.rowTitle, { color: colors.text }]}>Editar cadastro</Text><Text style={[styles.detail, { color: colors.textMuted }]}>{account?.role === 'owner' ? 'Dados da empresa e contato' : 'Dados pessoais e foto de perfil'}</Text></View>
        <Text style={[styles.chevron, { color: colors.textMuted }]}>›</Text>
      </Pressable>
      <View style={[styles.separator, { backgroundColor: colors.border }]} />
      <Pressable accessibilityRole="button" onPress={() => open('profiles')} style={styles.row}>
        <SymbolView name={{ ios: 'person.2.fill', android: 'people', web: 'people' }} size={22} tintColor={colors.primary} />
        <View style={styles.rowText}><Text style={[styles.rowTitle, { color: colors.text }]}>Perfis e interesses</Text><Text style={[styles.detail, { color: colors.textMuted }]}>Modalidades e perfis da conta</Text></View>
        <Text style={[styles.chevron, { color: colors.textMuted }]}>›</Text>
      </Pressable>
    </View>

    {hasBothProfiles && <><Text style={[styles.sectionTitle, { color: colors.textMuted }]}>TROCAR PERFIL</Text>
      <Pressable accessibilityRole="button" disabled={switching} onPress={() => void switchProfile()} style={[styles.group, styles.row, { backgroundColor: colors.surface, borderColor: colors.border, opacity: switching ? .5 : 1 }]}>
        <SymbolView name={{ ios: 'arrow.left.arrow.right', android: 'swap_horiz', web: 'swap_horiz' }} size={22} tintColor={colors.primary} />
        <View style={styles.rowText}><Text style={[styles.rowTitle, { color: colors.text }]}>{account?.role === 'athlete' ? 'Usar perfil de gestor' : 'Usar perfil de atleta'}</Text><Text style={[styles.detail, { color: colors.textMuted }]}>Mudar para o outro perfil da sua conta</Text></View>
        <Text style={[styles.chevron, { color: colors.textMuted }]}>›</Text>
      </Pressable></>}
    {!!error && <Text accessibilityRole="alert" style={[styles.error, { color: colors.error }]}>{error}</Text>}

    <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>APARÊNCIA</Text>
    <View style={[styles.group, styles.appearance, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text style={[styles.rowTitle, { color: colors.text }]}>Tema do aplicativo</Text>
      <Text style={[styles.detail, { color: colors.textMuted }]}>Escolha a aparência que fica melhor para você.</Text>
      <View style={styles.themeOptions}>
        {([['auto', 'Sistema'], ['light', 'Claro'], ['dark', 'Escuro']] as const).map(([value, title]) =>
          <Pressable key={value} accessibilityRole="radio" accessibilityLabel={title} accessibilityState={{ selected: preference === value }} onPress={() => setPreference(value)} style={[styles.themeOption, { borderColor: preference === value ? colors.primary : colors.border, backgroundColor: preference === value ? colors.surfaceMuted : colors.surface }]}>
            <Text style={[styles.themeLabel, { color: preference === value ? colors.primary : colors.text }]}>{title}</Text>
          </Pressable>)}
      </View>
    </View>
  </AppPage>;
}

const styles = StyleSheet.create({
  account: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderWidth: 1, borderRadius: 18 },
  avatar: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  accountText: { flex: 1, gap: 2 }, accountName: { fontSize: 17, fontWeight: '800' },
  detail: { fontSize: 13, lineHeight: 18 },
  sectionTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 1, marginTop: 28, marginBottom: 10 },
  group: { borderWidth: 1, borderRadius: 18, overflow: 'hidden' },
  row: { minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 12 },
  rowText: { flex: 1, gap: 3 }, rowTitle: { fontSize: 15, fontWeight: '800' }, chevron: { fontSize: 25 },
  separator: { height: 1, marginLeft: 52 }, error: { fontSize: 13, marginTop: 10 },
  appearance: { padding: 16, gap: 4 }, themeOptions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  themeOption: { flex: 1, minHeight: 44, borderWidth: 1, borderRadius: 11, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  themeLabel: { fontSize: 13, fontWeight: '700' },
});
