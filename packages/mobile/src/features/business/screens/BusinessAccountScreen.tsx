import { useState } from 'react';
import { useRouter } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Text, View } from 'react-native';
import { PrimaryButton } from '@/src/components/PrimaryButton';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { useAuthSession } from '../../auth/session/AuthSessionProvider';
import { WorkspacePage } from '../components/WorkspacePage';
import { workspaceStyles as styles } from '../components/workspaceStyles';

export function BusinessAccountScreen() {
  const { account, signOut, selectRole } = useAuthSession();
  const { colors } = useAppTheme();
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState('');
  async function leave() {
    setLeaving(true); setError('');
    try { await signOut(); router.replace('/'); }
    catch { setError('Não foi possível sair. Tente novamente.'); setLeaving(false); }
  }
  return <WorkspacePage title="Minha conta" subtitle="Seu perfil de gestão no Juppi.">
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={[styles.avatar, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}><SymbolView name={{ ios: 'person.fill', android: 'person', web: 'person' }} tintColor={colors.primary} size={30} /></View>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>{account?.name}</Text><Text style={[styles.body, { color: colors.textMuted }]}>{account?.email}</Text>
      <Text style={[styles.body, { color: colors.text }]}>Perfil: gestor de arenas</Text>{!!account?.arenaName && <Text style={[styles.body, { color: colors.textMuted }]}>Arena informada no cadastro: {account.arenaName}</Text>}
    </View>
    <PrimaryButton label="Configurações · Editar cadastro" secondary onPress={() => router.push({pathname:'/account/[section]',params:{section:'settings'}})} />
    <PrimaryButton label="Perfis e interesses" secondary onPress={()=>router.push({pathname:'/account/[section]',params:{section:'profiles'}})}/>
    <PrimaryButton label="Ver meus espaços" secondary onPress={() => router.navigate('/manager/venues')} />
    <PrimaryButton label="Usar meu perfil de atleta" secondary onPress={()=>void selectRole('athlete').then(()=>router.replace('/(tabs)')).catch(e=>setError(e.message))}/>
    <PrimaryButton label="Sair da conta" loading={leaving} onPress={() => void leave()} />
    {!!error && <Text accessibilityRole="alert" style={[styles.body, { color: colors.error }]}>{error}</Text>}
  </WorkspacePage>;
}
