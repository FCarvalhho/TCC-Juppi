import { useCallback, useState } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { PrimaryButton } from '@/src/components/PrimaryButton';
import { useAuthSession } from '../../auth/session/AuthSessionProvider';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { localDate, displayDate } from '../../booking/lib/date';
import type { OwnerWorkspaceService } from '../types/workspace';
import { WorkspacePage } from '../components/WorkspacePage';
import { WorkspaceState } from '../components/WorkspaceState';
import { WorkspaceChip } from '../components/WorkspaceChip';
import { WorkspaceBookingCard } from '../components/WorkspaceBookingCard';
import { workspaceStyles as styles } from '../components/workspaceStyles';
import { useWorkspaceResource } from '../hooks/useWorkspaceResource';
import { formatMoney } from '../lib/workspace';

export function BusinessDashboardScreen({ service }: { service: OwnerWorkspaceService }) {
  const router = useRouter();
  const { colors } = useAppTheme();
  const { account } = useAuthSession();
  const [offset, setOffset] = useState(0);
  const date = localDate(offset);
  const load = useCallback(() => service.dashboard(date), [service, date]);
  const resource = useWorkspaceResource(load);
  const dashboard = resource.data;
  return <WorkspacePage title="Sua arena em movimento" subtitle={`Olá, ${account?.name ?? 'gestor'}. Acompanhe seus espaços e organize as próximas partidas.`}>
    <View style={styles.chips}><WorkspaceChip label="Hoje" selected={offset === 0} onPress={() => setOffset(0)} /><WorkspaceChip label="Amanhã" selected={offset === 1} onPress={() => setOffset(1)} /></View>
    <WorkspaceState {...resource} onRetry={resource.refresh} />
    {dashboard && <>
      <Text style={[styles.body, { color: colors.textMuted }]}>Resumo de {displayDate(date)}</Text>
      <View style={styles.metrics}>{[
        { label: 'Meus espaços', value: String(dashboard.venues.length) },
        { label: 'Reservas confirmadas', value: String(dashboard.metrics.confirmed) },
        { label: 'Horas reservadas', value: `${dashboard.metrics.reservedHours}h` },
        { label: 'Valor das reservas', value: formatMoney(dashboard.metrics.bookedValue) },
      ].map((metric) => <View key={metric.label} style={[styles.metric, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.metricLabel, { color: colors.textMuted }]}>{metric.label}</Text><Text style={[styles.metricValue, { color: colors.primary }]}>{metric.value}</Text></View>)}</View>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.sectionTitle, { color: colors.text }]}>Seu próximo espaço começa aqui</Text><Text style={[styles.body, { color: colors.textMuted }]}>Cadastre uma quadra ou atualize as informações dos seus espaços.</Text><PrimaryButton label="Cadastrar espaço" onPress={() => router.push('/business/setup')} /><PrimaryButton label="Gerenciar meus espaços" secondary onPress={() => router.navigate('/manager/venues')} /></View>
      <View style={styles.sectionHeading}><Text style={[styles.sectionTitle, { color: colors.text }]}>Agenda do dia</Text><Pressable accessibilityRole="button" accessibilityLabel="Ver todas as reservas" style={styles.link} onPress={() => router.navigate('/manager/bookings')}><Text style={[styles.linkText, { color: colors.primary }]}>Ver reservas</Text></Pressable></View>
      {dashboard.bookings.length ? dashboard.bookings.slice(0, 3).map((booking) => <WorkspaceBookingCard key={booking.id} booking={booking} />) : <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.emptyTitle, { color: colors.text }]}>Agenda livre por aqui</Text><Text style={[styles.body, { color: colors.textMuted }]}>As reservas dos atletas nos seus espaços aparecerão aqui. Experimente uma reserva na conta de atleta e volte para o gestor.</Text></View>}
    </>}
  </WorkspacePage>;
}
