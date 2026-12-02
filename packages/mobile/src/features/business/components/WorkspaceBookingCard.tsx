import { Text, View } from 'react-native';
import type { ReactNode } from 'react';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import type { Booking } from '../../booking/types/booking';
import { displayDate } from '../../booking/lib/date';
import { CATEGORY_LABELS } from '../../catalog/types/catalog';
import { formatMoney } from '../lib/workspace';
import { workspaceStyles as styles } from './workspaceStyles';

export function WorkspaceBookingCard({ booking, action }: { booking: Booking; action?: ReactNode }) {
  const { colors } = useAppTheme();
  return <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
    <View style={styles.row}><Text style={[styles.name, styles.grow, { color: colors.text }]}>{booking.time} · {booking.venueName}</Text><View style={[styles.badge, { borderColor: colors.border, backgroundColor: colors.surfaceMuted }]}><Text style={[styles.badgeText, { color: booking.status === 'confirmed' ? colors.success : colors.textMuted }]}>{booking.statusLabel ?? (booking.status === 'confirmed' ? 'Confirmada' : 'Cancelada')}</Text></View></View>
    <Text style={[styles.body, { color: colors.text }]}>{booking.contactName}</Text>
    <Text style={[styles.body, { color: colors.textMuted }]}>{displayDate(booking.date)} · {CATEGORY_LABELS[booking.sport]} · {booking.durationHours}h</Text>
    <Text style={[styles.name, { color: colors.primary }]}>{formatMoney(booking.total)} <Text style={styles.body}>· valor da reserva</Text></Text>
    {!!booking.receiptStatus&&<Text style={{color:colors.textMuted}}>Recebimento: {booking.receiptStatus}{booking.receivedAmount!=null?' · '+formatMoney(booking.receivedAmount):''}</Text>}
    {action}
  </View>;
}
