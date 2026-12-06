import { useCallback } from 'react';
import { useRouter } from 'expo-router';
import { Image, Text, View } from 'react-native';
import { PrimaryButton } from '@/src/components/PrimaryButton';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { CATEGORY_LABELS } from '../../catalog/types/catalog';
import { catalogImages } from '../../catalog/services/catalogImages';
import type { OwnerWorkspaceService } from '../types/workspace';
import { WorkspacePage } from '../components/WorkspacePage';
import { WorkspaceState } from '../components/WorkspaceState';
import { workspaceStyles as styles } from '../components/workspaceStyles';
import { useWorkspaceResource } from '../hooks/useWorkspaceResource';
import { formatMoney } from '../lib/workspace';

export function BusinessVenuesScreen({ service }: { service: OwnerWorkspaceService }) {
  const { colors } = useAppTheme();
  const router = useRouter();
  const load = useCallback(() => service.listVenues(), [service]);
  const resource = useWorkspaceResource(load);
  return <WorkspacePage title="Meus espaços" subtitle="Cadastre quadras e mantenha informações e valores atualizados.">
    <PrimaryButton label="Arenas, quadras e horários" secondary onPress={() => router.push('/manager/operations')} />
    <PrimaryButton label="Cadastrar espaço" onPress={() => router.push('/business/setup')} />
    <WorkspaceState {...resource} onRetry={resource.refresh} />
    {resource.data?.map((venue) => <View key={venue.id} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Image source={venue.photoUri?{uri:venue.photoUri}:catalogImages[venue.imageKey]} resizeMode="cover" style={styles.photo} accessibilityLabel={`Foto de ${venue.name}`} />
      <Text style={[styles.sectionTitle, { color: colors.text }]}>{venue.name}</Text><Text style={[styles.body, { color: colors.textMuted }]}>{venue.arenaName} · {venue.neighborhood} · {venue.city}</Text><Text style={[styles.body, { color: colors.textMuted }]}>{venue.categories.map((category) => CATEGORY_LABELS[category]??category).join(' · ')}</Text>
      <Text style={[styles.body,{color:venue.arenaActive&&venue.courtActive&&venue.publicationStatus==='PUBLICADA'?colors.success:colors.textMuted}]}>
        Arena: {venue.publicationStatus.replaceAll('_',' ')||'Em análise'} · {venue.arenaActive?'ativa':'pausada'} · Quadra: {venue.courtActive?'ativa':'pausada'}
      </Text>
      {venue.publicationStatus!=='PUBLICADA'&&<Text style={[styles.body,{color:colors.textMuted}]}>Para aparecer ao atleta, o gestor precisa estar aprovado e a arena publicada. Confira também os horários da quadra em Gerenciar quadra e horários.</Text>}
      <Text style={[styles.name, { color: colors.primary }]}>{formatMoney(venue.pricePerHour)} / {venue.unit==='POR_SESSAO'?'sessão':'hora'}</Text>
      <Text style={[styles.body, { color: colors.textMuted }]}>{venue.amenities.join(' · ') || 'Sem comodidades informadas'}</Text>
      <PrimaryButton label="Editar dados da arena" secondary onPress={() => router.push({pathname:'/manager/operations',params:{arena:venue.arenaId,name:venue.arenaName,edit:'arena'}})} />
      <PrimaryButton label="Editar quadra, modalidades e preço" secondary onPress={() => router.push({pathname:'/manager/operations',params:{arena:venue.arenaId,name:venue.arenaName,edit:'court',court:venue.id}})} />
      <PrimaryButton label="Gerenciar quadra e horários" secondary onPress={() => router.push({pathname:'/manager/operations',params:{arena:venue.arenaId,name:venue.arenaName}})} />
    </View>)}
    {resource.data?.length === 0 && <View style={styles.empty}><Text style={[styles.emptyTitle, { color: colors.text }]}>Seu primeiro espaço começa aqui</Text><Text style={[styles.body, { color: colors.textMuted }]}>Use o cadastro para adicionar uma quadra à sua conta e preparar sua publicação no catálogo.</Text></View>}
  </WorkspacePage>;
}
