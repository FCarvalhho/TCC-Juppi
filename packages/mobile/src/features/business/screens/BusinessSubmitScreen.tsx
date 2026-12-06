import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import { AppPage } from '@/src/components/AppPage';
import { PrimaryButton } from '@/src/components/PrimaryButton';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { CATEGORY_LABELS } from '@/src/features/catalog/types/catalog';
import type { BusinessService, BusinessVenue } from '../types/business';
import { photoForm, type SelectedPhoto } from '../../profile/services/photo';
import { selectCatalogPhoto } from '../../catalog/services/selectCatalogPhoto';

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
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [courtPhoto, setCourtPhoto] = useState<SelectedPhoto | null>(null);
  const [arenaPhoto, setArenaPhoto] = useState<SelectedPhoto | null>(null);
  function retry() { setLoading(true); setError(''); setLoadError(false); setAttempt(value => value + 1); }
  useEffect(() => {
    let active = true;
    service.get().then((value) => { if (active) setVenue(value); })
      .catch(() => { if (active) { setLoadError(true); setError('Não foi possível carregar o cadastro.'); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [service, attempt]);
  async function submit() {
    setSaving(true);
    setError('');
    try { await service.submit({ ...(arenaPhoto ? { arena: await photoForm(arenaPhoto) } : {}), ...(courtPhoto ? { court: await photoForm(courtPhoto) } : {}) }); router.dismissTo('/manager'); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível concluir.'); }
    finally { setSaving(false); }
  }
  return <AppPage title="Revisar espaço" subtitle="Confira os dados antes de salvar."
    footer={<PrimaryButton label="Salvar cadastro" disabled={!venue || loading || loadError} loading={saving} onPress={() => void submit()} />}>
    {loading ? <ActivityIndicator color={colors.primary} /> : venue ? <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Image source={courtPhoto?{uri:courtPhoto.uri}:venue.photoUri?{uri:venue.photoUri}:images[venue.imageKey]} style={styles.image} resizeMode="cover" accessibilityLabel="Imagem do espaço" />
      {!courtPhoto && !venue.photoUri && <Text style={{color:colors.textMuted,paddingHorizontal:18,paddingTop:8,fontSize:12}}>Imagem ilustrativa</Text>}
      <View style={styles.body}><Text style={[styles.name, { color: colors.text }]}>{venue.name || 'Nome do espaço'}</Text>
        <Text style={{ color: colors.textMuted }}>{venue.address} · {venue.neighborhood}, {venue.city}</Text>
        <Text style={{ color: colors.primary, fontWeight: '800' }}>{CATEGORY_LABELS[venue.sport]} · R$ {venue.pricePerHour}/{venue.unit==='POR_SESSAO'?'sessão':'hora'}</Text>
        <Text style={{ color: colors.textMuted }}>{venue.amenities.join(' · ') || 'Sem comodidades informadas'}</Text>
        {!!venue.description && <Text style={{ color: colors.text }}>{venue.description}</Text>}</View>
    </View> : <Text style={{ color: colors.error }}>Cadastro não encontrado.</Text>}
    {!!venue && <View style={{ marginTop: 16, gap: 10 }}><Text style={{color:colors.text,fontWeight:'800',fontSize:18}}>Fotos do catálogo</Text>
      <Text style={{color:colors.textMuted}}>A quadra e a arena têm fotos principais separadas. Confira a prévia e salve o cadastro para enviar as imagens.</Text>
      <PrimaryButton label={courtPhoto || venue.photoUri ? 'Trocar foto da quadra' : 'Adicionar foto da quadra'} secondary disabled={saving} onPress={() => void selectCatalogPhoto().then(photo => { if (photo) { setCourtPhoto(photo); setError(''); } }).catch(cause => setError(cause instanceof Error ? cause.message : 'Não foi possível escolher a foto.'))} />
      {!!courtPhoto && <PrimaryButton label="Descartar foto escolhida da quadra" secondary disabled={saving} onPress={() => setCourtPhoto(null)} />}
      <PrimaryButton label={arenaPhoto ? 'Trocar foto da arena' : 'Adicionar foto da arena'} secondary disabled={saving} onPress={() => void selectCatalogPhoto().then(photo => { if (photo) { setArenaPhoto(photo); setError(''); } }).catch(cause => setError(cause instanceof Error ? cause.message : 'Não foi possível escolher a foto.'))} />
      {!!arenaPhoto && <Image source={{uri:arenaPhoto.uri}} style={{width:'100%',height:130,borderRadius:12}} resizeMode="cover" accessibilityLabel="Prévia da foto da arena" />}
      {!!arenaPhoto && <PrimaryButton label="Descartar foto escolhida da arena" secondary disabled={saving} onPress={() => setArenaPhoto(null)} />}
      <Text style={{ color: colors.textMuted, fontSize: 12 }}>Fotos opcionais · JPG ou PNG · até 2 MB e 4096 × 4096 pixels cada.</Text></View>}
    {loadError && !loading && <PrimaryButton label="Tentar carregar novamente" secondary onPress={retry} />}
    {!!error && <Text accessibilityRole="alert" style={{ color: colors.error, marginTop: 15 }}>{error}</Text>}
    <Text style={[styles.note, { color: colors.textMuted }]}>A publicação depende da aprovação do proprietário e da arena, e da configuração dos horários da quadra.</Text>
  </AppPage>;
}

const styles = StyleSheet.create({ card: { borderWidth: 1, borderRadius: 20, overflow: 'hidden' }, image: { width: '100%', height: 210 }, body: { padding: 18, gap: 9 }, name: { fontSize: 22, fontWeight: '900' }, note: { fontSize: 12, lineHeight: 19, marginTop: 16 } });
