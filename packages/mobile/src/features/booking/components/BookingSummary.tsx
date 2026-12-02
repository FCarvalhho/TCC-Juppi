import { StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { CATEGORY_LABELS } from '@/src/features/catalog/types/catalog';
import { displayDate } from '../lib/date';
import type { BookingDraft } from '../types/booking';

export function BookingSummary({ draft }: { draft: BookingDraft }) {
  const { colors } = useAppTheme();
  return <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
    <Text style={[styles.title, { color: colors.text }]}>{draft.venueName}</Text>
    <Text style={{ color: colors.textMuted }}>{draft.neighborhood} · {CATEGORY_LABELS[draft.sport]??draft.sport}</Text>
    <View style={[styles.separator, { backgroundColor: colors.border }]} />
    <Text style={{ color: colors.text }}>{displayDate(draft.date)} · {draft.time}</Text>
    <Text style={{ color: colors.textMuted }}>{draft.durationHours} {draft.durationHours === 1 ? 'hora' : 'horas'} de jogo</Text>
    {!!draft.preview?.avisoPagamento&&<Text style={{color:colors.textMuted,lineHeight:21}}>{draft.preview.avisoPagamento}</Text>}
    {!!draft.preview?.desconto&&<Text style={{color:colors.success}}>Desconto aplicado: R$ {draft.preview.desconto.toFixed(2).replace('.',',')}</Text>}
    <View style={[styles.separator, { backgroundColor: colors.border }]} />
    <View style={styles.row}><Text style={{ color: colors.textMuted }}>R$ {draft.pricePerHour.toFixed(2).replace('.',',')} × {draft.unit==='POR_SESSAO'?'1 sessão':draft.durationHours+' hora(s)'}</Text>
      <Text style={[styles.total, { color: colors.primary }]}>R$ {draft.total.toFixed(2).replace('.',',')}</Text></View>
  </View>;
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 20, padding: 18, gap: 7 }, title: { fontSize: 20, fontWeight: '800' },
  separator: { height: 1, marginVertical: 8 }, row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, total: { fontSize: 21, fontWeight: '900' },
});
