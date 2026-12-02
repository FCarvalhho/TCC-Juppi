import { StyleSheet, Text, View } from 'react-native';
import { AppPage } from '@/src/components/AppPage';
import { useAppTheme } from '@/src/theme/AppThemeProvider';

export function PolicyScreen() {
  const { colors } = useAppTheme();
  return <AppPage title="Cancelamento" subtitle="Condições da sua reserva">
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text style={[styles.title, { color: colors.text }]}>Cancelamento pelo atleta</Text>
      <Text style={[styles.body, { color: colors.textMuted }]}>Mais de 6 horas antes do início: reembolso integral. Até 6 horas antes do início: reembolso de 50%. Após o início ou em caso de ausência, não há reembolso. Consulte a prévia da sua reserva antes de confirmar.</Text>
    </View>
    <Text style={[styles.note, { color: colors.textMuted }]}>Se a arena cancelar, você poderá escolher reembolso integral ou remarcação dentro do prazo informado de 7 dias. Reembolso solicitado e reembolso concluído são etapas diferentes.</Text>
  </AppPage>;
}

const styles = StyleSheet.create({ card: { borderWidth: 1, borderRadius: 20, padding: 20 }, title: { fontSize: 20, fontWeight: '800', marginBottom: 10 }, body: { fontSize: 15, lineHeight: 23 }, note: { fontSize: 12, lineHeight: 19, marginTop: 20 } });
