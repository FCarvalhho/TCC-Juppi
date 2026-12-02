import {RestorePayment} from '../components/RestorePayment';
import { useCallback, useState, useEffect } from 'react';
import { useRouter, useFocusEffect } from 'expo-router';
import { ActivityIndicator, AppState, StyleSheet, Text, View } from 'react-native';
import { AppPage } from '@/src/components/AppPage';
import { PrimaryButton } from '@/src/components/PrimaryButton';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { BookingSummary } from '../components/BookingSummary';
import {PaymentDetails} from '../components/PaymentDetails';
import type { Booking, BookingService } from '../types/booking';

export function ConfirmationScreen({ id, service }: { id: string; service: BookingService }) {
  const router = useRouter();
  const { colors } = useAppTheme();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useFocusEffect(useCallback(() => {
    void attempt;
    let active = true;
    setLoading(true);
    setError('');
    service.get(id).then((result) => { if (active) setBooking(result); })
      .catch(() => { if (active) setError('Não foi possível carregar a reserva.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, service, attempt]));

  useEffect(()=>{const sub=AppState.addEventListener('change',state=>{if(state==='active')setAttempt(v=>v+1);});return()=>sub.remove();},[]);

  return <AppPage title={booking?.status === 'confirmed' ? 'Reserva confirmada' : 'Acompanhar reserva'} footer={<PrimaryButton label="Ver minhas reservas" onPress={() => router.replace('/account/purchases')} />}>
    {loading ? <ActivityIndicator color={colors.primary} /> : error ? <View>
      <Text accessibilityRole="alert" style={{ color: colors.error }}>{error}</Text>
      <PrimaryButton label="Tentar novamente" onPress={() => setAttempt((value) => value + 1)} />
    </View> : !booking ? <Text style={{ color: colors.error }}>Reserva não encontrada.</Text> : <>
      <View style={[styles.hero, { backgroundColor: colors.surfaceMuted }]}>
        <Text style={[styles.mark, { color: colors.primary }]}>{booking.status==='confirmed'?'✓':'◷'}</Text>
        <Text style={[styles.title, { color: colors.text }]}>{booking?.status === 'confirmed' ? 'Tudo pronto para jogar!' : booking.status==='pending'?'Aguardando pagamento':'Acompanhe o estado da reserva'}</Text>
        <Text style={[styles.description, { color: colors.textMuted }]}>{booking.statusLabel ?? booking.status} · #{booking.id}</Text>
      </View>
      <BookingSummary draft={booking} />
      {!booking.checkoutId&&<RestorePayment reservationId={booking.id} service={service} onRestored={()=>setAttempt(v=>v+1)}/>}
      <PaymentDetails booking={booking} onRefresh={()=>setAttempt(v=>v+1)}/>
      <Text style={[styles.note, { color: colors.textMuted }]}>Acompanhe o status atualizado em Minhas reservas.</Text>
    </>}
  </AppPage>;
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', borderRadius: 24, padding: 28, marginBottom: 20 }, mark: { fontSize: 55, fontWeight: '900' },
  title: { fontSize: 25, fontWeight: '900', textAlign: 'center', marginTop: 10 }, description: { fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 8 },
  note: { fontSize: 12, lineHeight: 19, marginTop: 18 },
});
