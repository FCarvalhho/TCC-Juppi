import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { AppPage } from '@/src/components/AppPage';
import { PrimaryButton } from '@/src/components/PrimaryButton';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import type { Booking, BookingService } from '../types/booking';

export function ReviewScreen({ id, service }: { id: string; service: BookingService }) {
  const router = useRouter();
  const { colors } = useAppTheme();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    service.get(id).then((result) => { if (active) setBooking(result); })
      .catch(() => { if (active) setError('Não foi possível carregar a reserva.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, service]);

  async function submit() {
    if (!booking || rating === 0) return;
    setSaving(true);
    setError('');
    try { await service.review(booking.id, rating, comment.trim()); router.replace('/account/reviews'); }
    catch { setError('Não foi possível salvar sua avaliação.'); }
    finally { setSaving(false); }
  }

  return <AppPage title="Avaliar espaço" footer={<PrimaryButton label="Salvar avaliação" onPress={() => void submit()} disabled={!booking || rating === 0} loading={saving} />}>
    {loading ? <ActivityIndicator color={colors.primary} /> : !booking ? <Text style={{ color: colors.error }}>Reserva não encontrada.</Text> : <>
      <Text style={[styles.title, { color: colors.text }]}>{booking.venueName}</Text>
      <Text style={{ color: colors.textMuted }}>Como foi sua experiência no espaço?</Text>
      <View style={styles.stars}>{[1, 2, 3, 4, 5].map((value) => <Pressable key={value} accessibilityRole="button" accessibilityLabel={`${value} estrelas`} accessibilityState={{ selected: rating === value }} onPress={() => setRating(value)} style={styles.star}>
        <Text style={{ color: value <= rating ? colors.primary : colors.border, fontSize: 36 }}>★</Text>
      </Pressable>)}</View>
      <TextInput accessibilityLabel="Comentário da avaliação" multiline value={comment} onChangeText={setComment} placeholder="Conte um pouco sobre o espaço (opcional)" placeholderTextColor={colors.textMuted}
        style={[styles.input, { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border }]} />
      <Text style={[styles.note, { color: colors.textMuted }]}>Sua avaliação será enviada ao serviço.</Text>
    </>}
    {!!error && <Text accessibilityRole="alert" style={{ color: colors.error, marginTop: 16 }}>{error}</Text>}
  </AppPage>;
}

const styles = StyleSheet.create({ title: { fontSize: 24, fontWeight: '800', marginBottom: 8 }, stars: { flexDirection: 'row', marginVertical: 24 }, star: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' }, input: { borderWidth: 1, borderRadius: 16, minHeight: 130, padding: 16, textAlignVertical: 'top' }, note: { fontSize: 12, marginTop: 15 } });
