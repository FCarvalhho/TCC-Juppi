import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppPage } from '@/src/components/AppPage';
import { PrimaryButton } from '@/src/components/PrimaryButton';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { BookingSummary } from '../components/BookingSummary';
import type { BookingDraft, BookingService, PaymentMethod } from '../types/booking';

export function PaymentScreen({ draftId, service }: { draftId: string; service: BookingService }) {
  const router = useRouter();
  const { colors } = useAppTheme();
  const [draft, setDraft] = useState<BookingDraft | null>(null);
  const [method, setMethod] = useState<PaymentMethod>('pix');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    service.getDraft(draftId).then((value) => { if (active) {setDraft(value);if(value?.method)setMethod(value.method);} })
      .catch(() => { if (active) setError('Não foi possível carregar o pagamento.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [draftId, service]);

  async function confirm() {
    if (!draft || saving) return;
    setSaving(true);
    setError('');
    try {
      const booking = await service.confirm(draft.id, method);
      router.replace({ pathname: '/booking/confirmation/[id]', params: { id: booking.id } });
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível confirmar.');try{const saved=await service.getDraft(draft.id);if(saved){setDraft(saved);if(saved.method)setMethod(saved.method);}}catch{/* Mantém a mensagem original para permitir nova tentativa. */} }
    finally { setSaving(false); }
  }

  return <AppPage title="Pagamento" subtitle="Confira a reserva e escolha como pagar."
    footer={<PrimaryButton label={draft?.method?"Retomar pagamento":"Continuar para o Asaas"} onPress={() => void confirm()} disabled={!draft} loading={saving} />}>
    {loading ? <ActivityIndicator color={colors.primary} /> : !draft ? <Text style={{ color: colors.error }}>Resumo não encontrado.</Text> : <>
      <BookingSummary draft={draft} />
      <Text style={{color:colors.textMuted,marginTop:18,lineHeight:22}}>1. Escolha a forma de pagamento → 2. Pague no Asaas → 3. Acompanhe a confirmação</Text>
      {!!draft.method&&<Text style={{color:colors.primary,marginTop:12}}>Sua tentativa anterior será retomada com a mesma forma de pagamento.</Text>}
      <Text style={[styles.heading, { color: colors.text }]}>Como deseja pagar?</Text>
      {([{ id: 'pix', title: 'Pix', detail: 'QR Code e código Pix na página do Asaas' }, { id: 'card', title: 'Cartão', detail: 'Preencha os dados do cartão na página segura do Asaas' }] as const).map((option) =>
        <Pressable key={option.id} accessibilityRole="radio" accessibilityState={{ checked: method === option.id }} disabled={saving||!!draft.method} onPress={() => setMethod(option.id)}
          style={[styles.option, { backgroundColor: colors.surface, borderColor: method === option.id ? colors.primary : colors.border }]}>
          <View style={[styles.radio, { borderColor: colors.primary }]}>{method === option.id && <View style={[styles.radioInner, { backgroundColor: colors.primary }]} />}</View>
          <View><Text style={[styles.optionTitle, { color: colors.text }]}>{option.title}</Text><Text style={{ color: colors.textMuted }}>{option.detail}</Text></View>
        </Pressable>)}
      <Text style={[styles.disclaimer, { color: colors.textMuted }]}>A reserva só estará confirmada quando o serviço informar o pagamento.</Text>
    </>}
    {!!error && <Text accessibilityRole="alert" style={{ color: colors.error, marginTop: 16 }}>{error}</Text>}
  </AppPage>;
}

const styles = StyleSheet.create({
  heading: { fontSize: 20, fontWeight: '800', marginTop: 28, marginBottom: 16 }, option: { borderWidth: 1, borderRadius: 16, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 12, minHeight: 78 },
  radio: { width: 22, height: 22, borderWidth: 2, borderRadius: 11, alignItems: 'center', justifyContent: 'center' }, radioInner: { width: 10, height: 10, borderRadius: 5 },
  optionTitle: { fontSize: 16, fontWeight: '800', marginBottom: 3 }, disclaimer: { fontSize: 12, lineHeight: 19, marginTop: 14 },
});
