import { AthleteAvatar } from '../components/AthleteAvatar';
import { useState, type ComponentProps } from 'react';
import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { BrandHeader } from '@/src/components/BrandHeader';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { useAuthSession } from '@/src/features/auth/session/AuthSessionProvider';
import type { AccountSection } from '../types/accountSection';

type MenuItem = { label: string; icon: ComponentProps<typeof SymbolView>['name']; section: AccountSection };

const menuItems: MenuItem[] = [
  {label:'Benefícios',section:'benefits',icon:{ios:'star',android:'star',web:'star'}},
  {label:'Perfis e interesses',section:'profiles',icon:{ios:'person',android:'person',web:'person'}},
  {label:'Reembolsos e remarcações',section:'solutions',icon:{ios:'calendar',android:'calendar_month',web:'calendar_month'}},
  { label: 'Compras', section: 'purchases', icon: { ios: 'bag', android: 'shopping_bag', web: 'shopping_bag' } },
  { label: 'Histórico', section: 'history', icon: { ios: 'clock.arrow.circlepath', android: 'history', web: 'history' } },
  { label: 'Avaliações', section: 'reviews', icon: { ios: 'star', android: 'star', web: 'star' } },
  { label: 'Configurações', section: 'settings', icon: { ios: 'gearshape', android: 'settings', web: 'settings' } },
];

export function ProfileScreen() {
  const router = useRouter();
  const { account, signOut: endSession, selectRole } = useAuthSession();
  const { colors, mode } = useAppTheme();
  const [leaving, setLeaving] = useState(false);
  const [feedback, setFeedback] = useState('');

  async function signOut() {
    setLeaving(true);
    setFeedback('');
    try {
      await endSession();
      router.replace('/');
    } catch {
      setFeedback('Não foi possível encerrar a sessão. Tente novamente.');
      setLeaving(false);
    }
  }

  return <SafeAreaView edges={['top']} style={[styles.container, { backgroundColor: colors.background }]}>
    <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
    <ScrollView contentContainerStyle={styles.content}>
      <BrandHeader />
      <View style={styles.intro}>
        <View style={[styles.avatar, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
          {account?.role==='athlete'?<AthleteAvatar email={account.email}/>:<SymbolView name={{ ios: 'person.fill', android: 'person', web: 'person' }} size={32} tintColor={colors.primary} />}
        </View>
        <View style={styles.introText}>
          <Text style={[styles.title, { color: colors.text }]}>{account?.name ?? 'Minha conta'}</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>{account?.role === 'owner' ? 'Conta de anfitrião' : 'Conta de atleta'}</Text>
        </View>
      </View>
      <Pressable accessibilityRole="button" onPress={()=>void selectRole('owner').then(()=>router.replace('/manager')).catch(e=>setFeedback(e.message))} style={[styles.ownerCard,{backgroundColor:colors.surfaceMuted,borderColor:colors.border}]}><Text style={[styles.ownerTitle,{color:colors.text}]}>Usar meu perfil de gestor →</Text></Pressable>
      {account?.role === 'owner' && <Pressable accessibilityRole="button" onPress={() => router.push('/manager')} style={[styles.ownerCard, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
        <Text style={[styles.ownerTitle, { color: colors.text }]}>Área do gestor</Text>
        <Text style={{ color: colors.textMuted }}>Gerencie seus espaços e acompanhe as reservas</Text>
      </Pressable>}
      <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>MENU</Text>
      <View style={[styles.menu, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        {menuItems.map((item, index) => <Pressable key={item.label} accessibilityRole="button" accessibilityLabel={item.label}
          onPress={() => router.push({ pathname: '/account/[section]', params: { section: item.section } })}
          style={[styles.row, index > 0 && { borderTopWidth: 1, borderTopColor: colors.border }]}>
          <SymbolView name={item.icon} size={22} tintColor={colors.primary} />
          <Text style={[styles.rowLabel, { color: colors.text }]}>{item.label}</Text>
          <Text style={[styles.chevron, { color: colors.textMuted }]}>›</Text>
        </Pressable>)}
      </View>
      <Pressable accessibilityRole="button" disabled={leaving} onPress={() => void signOut()}
        style={[styles.signOut, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <SymbolView name={{ ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' }} size={22} tintColor={colors.error} />
        <Text style={[styles.rowLabel, { color: colors.error }]}>{leaving ? 'Saindo...' : 'Sair'}</Text>
      </Pressable>
      {!!feedback && <Text style={{ color: colors.error }}>{feedback}</Text>}
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  container: { flex: 1 }, content: { paddingHorizontal: 20, paddingBottom: 32 },
  intro: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 26, marginBottom: 30 },
  avatar: { width: 60, height: 60, borderWidth: 1, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  introText: { flex: 1 }, title: { fontSize: 25, fontWeight: '800' }, subtitle: { marginTop: 3, fontSize: 14 },
  ownerCard: { borderWidth: 1, borderRadius: 18, padding: 18, marginBottom: 26, gap: 5 }, ownerTitle: { fontSize: 17, fontWeight: '800' },
  sectionTitle: { fontSize: 12, fontWeight: '800', letterSpacing: 1, marginBottom: 12 },
  menu: { borderWidth: 1, borderRadius: 18, overflow: 'hidden' },
  row: { minHeight: 58, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 14 },
  rowLabel: { flex: 1, fontSize: 15, fontWeight: '700' }, chevron: { fontSize: 25 },
  signOut: { borderWidth: 1, borderRadius: 18, minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, marginTop: 16 },
});
