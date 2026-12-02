import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import { AppPage } from '@/src/components/AppPage';
import { PrimaryButton } from '@/src/components/PrimaryButton';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { CATEGORY_LABELS } from '@/src/features/catalog/types/catalog';
import type { BusinessService, BusinessVenue } from '../types/business';

const images = {
  football: require('../../../../assets/images/catalog/football.jpg'),
  beach: require('../../../../assets/images/catalog/beach-tennis.jpg'),
  volleyball: require('../../../../assets/images/catalog/volleyball.jpg'),
};

export function BusinessSubmitScreen({ service }: { service: BusinessService }) {
  const router = useRouter();
  const { colors } = useAppTheme();
  const [venue, setVenue] = useState<BusinessVenue | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    service.get().then((value) => { if (active) setVenue(value); })
      .catch(() => { if (active) setError('Não foi possível carregar o cadastro.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [service]);
  async function submit() {
    setSaving(true);
    setError('');
    try { await service.submit(); router.dismissTo('/manager'); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível concluir.'); }
    finally { setSaving(false); }
  }
  return <AppPage title="Revisar espaço" subtitle="Confira os dados antes de salvar."
    footer={<PrimaryButton label="Salvar cadastro" disabled={!venue} loading={saving} onPress={() => void submit()} />}>
    {loading ? <ActivityIndicator color={colors.primary} /> : venue ? <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Image source={images[venue.imageKey]} style={styles.image} resizeMode="cover" accessibilityLabel="Imagem ilustrativa da modalidade" />
      <Text style={{color:colors.textMuted,paddingHorizontal:18,paddingTop:8,fontSize:12}}>Imagem ilustrativa</Text>
      <View style={styles.body}><Text style={[styles.name, { color: colors.text }]}>{venue.name || 'Nome do espaço'}</Text>
        <Text style={{ color: colors.textMuted }}>{venue.address} · {venue.neighborhood}, {venue.city}</Text>
        <Text style={{ color: colors.primary, fontWeight: '800' }}>{CATEGORY_LABELS[venue.sport]} · R$ {venue.pricePerHour}/{venue.unit==='POR_SESSAO'?'sessão':'hora'}</Text>
        <Text style={{ color: colors.textMuted }}>{venue.amenities.join(' · ') || 'Sem comodidades informadas'}</Text>
        {!!venue.description && <Text style={{ color: colors.text }}>{venue.description}</Text>}</View>
    </View> : <Text style={{ color: colors.error }}>Cadastro não encontrado.</Text>}
    {!!error && <Text accessibilityRole="alert" style={{ color: colors.error, marginTop: 15 }}>{error}</Text>}
    <Text style={[styles.note, { color: colors.textMuted }]}>A publicação depende da aprovação do proprietário e da arena, e da configuração dos horários da quadra.</Text>
  </AppPage>;
}

const styles = StyleSheet.create({ card: { borderWidth: 1, borderRadius: 20, overflow: 'hidden' }, image: { width: '100%', height: 210 }, body: { padding: 18, gap: 9 }, name: { fontSize: 22, fontWeight: '900' }, note: { fontSize: 12, lineHeight: 19, marginTop: 16 } });
