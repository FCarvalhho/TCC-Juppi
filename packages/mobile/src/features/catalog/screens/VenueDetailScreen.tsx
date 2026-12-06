import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Alert, Image, Linking, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { CATEGORY_LABELS, type CatalogService, type Venue } from '../types/catalog';
import { VenueMap } from '../components/VenueMap';
import { distanceKm, formatDistance } from '../lib/geo';
import { googleMapsDirectionsUrl, googleMapsSearchUrl } from '../lib/mapUrls';
import { useVenueLocation } from '../hooks/useVenueLocation';
import { BRAND_COLORS } from '@/src/theme/palette';
import { PrimaryButton } from '@/src/components/PrimaryButton';

export function VenueDetailScreen({ id, service, selection={} }: { id: string; service: CatalogService; selection?:{inicio?:string;fim?:string;sport?:string} }) {
  const router = useRouter();
  const { colors, mode } = useAppTheme();
  const { width } = useWindowDimensions();
  const deviceLocation = useVenueLocation();
  const [venue, setVenue] = useState<Venue | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    Promise.resolve().then(()=>{if(active){setLoading(true);setLoadError('');}return service.getById(id);})
      .then((result) => { if (active) setVenue(result); })
      .catch(() => { if (active) setLoadError('Não foi possível carregar este espaço.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, service, loadAttempt]);

  async function openMap() {
    if (!venue) return;
    const url = deviceLocation.coordinates
      ? googleMapsDirectionsUrl(venue, deviceLocation.coordinates)
      : googleMapsSearchUrl(venue);
    try { await Linking.openURL(url); }
    catch { Alert.alert('Mapa indisponível', 'Não foi possível abrir o mapa neste dispositivo.'); }
  }

  return <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
    <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
    <View style={styles.header}>
      <Pressable accessibilityRole="button" accessibilityLabel="Voltar ao catálogo" onPress={() => router.back()} style={[styles.back, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={{ color: colors.primary, fontSize: 25 }}>‹</Text></Pressable>
      <Text style={[styles.headerTitle, { color: colors.text }]}>Detalhes do espaço</Text>
    </View>
    {loading ? <ActivityIndicator color={colors.primary} style={styles.loading} /> : loadError ? <View style={styles.empty}>
      <Text style={{ color: colors.error }}>{loadError}</Text>
      <Pressable accessibilityRole="button" onPress={() => setLoadAttempt((current) => current + 1)}><Text style={{ color: colors.primary }}>Tentar novamente</Text></Pressable>
    </View> : !venue ? <Text style={[styles.empty, { color: colors.textMuted }]}>Espaço não encontrado.</Text> :
      <ScrollView contentContainerStyle={styles.content}>
        <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={styles.gallery}>
          {venue.photos.map((photo, index) => <Image key={index} source={photo} resizeMode="cover" style={[styles.photo, { width: width - 32 }]} accessibilityLabel={`Imagem ${index + 1} de ${venue.name}`} />)}
        </ScrollView>
        <Text style={[styles.title, { color: colors.text }]}>{venue.name}</Text>
        <Text style={[styles.address, { color: colors.textMuted }]}>{venue.neighborhood} · {venue.city}</Text>
        <Text style={[styles.rating, { color: colors.text }]}>{venue.reputationUnavailable?'Avaliações indisponíveis no momento':`★ ${venue.rating.toFixed(1)} · ${venue.reviewCount} avaliações`}</Text>
        <View style={styles.tags}>{venue.categories.map((category) => <Text key={category} style={[styles.tag, { backgroundColor: colors.surfaceMuted, color: colors.primary }]}>{CATEGORY_LABELS[category]}</Text>)}</View>
        <View style={[styles.priceCard, { backgroundColor: colors.surface, borderColor: colors.border }]}><View><Text style={{ color: colors.textMuted }}>A partir de</Text><Text style={[styles.price, { color: colors.primary }]}>R$ {venue.pricePerHour}<Text style={styles.perHour}> / {venue.unit==='POR_SESSAO'?'sessão':'hora'}</Text></Text></View><Text style={{ color: venue.availableToday ? colors.success : colors.textMuted }}>{venue.availableToday ? 'Disponível hoje' : 'Sem horário hoje'}</Text></View>
        {venue.arenaId&&<PrimaryButton secondary label="Conhecer a arena, quadras e avaliações" onPress={()=>router.push({pathname:'/arena/[id]',params:{id:venue.arenaId!}})}/>}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Comodidades</Text>
        <Text style={[styles.amenities, { color: colors.textMuted }]}>{venue.amenities.join(' · ')}</Text>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Localização</Text>
        <View style={styles.mapLegend}>
          {deviceLocation.coordinates && <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: mode === 'dark' ? BRAND_COLORS.sky : BRAND_COLORS.blue }]} />
            <Text style={{ color: colors.text }}>Você</Text>
          </View>}
          <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: BRAND_COLORS.orange }]} />
            <Text style={{ color: colors.text }}>{venue.mapReference?.label ?? 'Local'}</Text></View>
        </View>
        {deviceLocation.coordinates ? <Text style={[styles.distance, { color: colors.text }]}>Distância em linha reta: {formatDistance(distanceKm(deviceLocation.coordinates, venue))}</Text> :
          <Text style={[styles.distance, { color: colors.textMuted }]}>{deviceLocation.status === 'checking' || deviceLocation.status === 'loading' ? 'Obtendo localização do celular...' : deviceLocation.status === 'permission-required' ? 'Ative sua localização para ver a distância.' : deviceLocation.status === 'denied' ? 'Permissão de localização negada no aparelho.' : 'Não foi possível obter sua localização.'}</Text>}
        {deviceLocation.coordinates && <Text style={[styles.accuracy, { color: colors.textMuted }]}>
          {deviceLocation.recent ? 'Usando localização recente do dispositivo. ' : ''}
          {deviceLocation.accuracyMeters == null ? 'O aparelho não informou a precisão da posição.' : `Precisão estimada pelo aparelho: ±${Math.ceil(deviceLocation.accuracyMeters)} m.`}
          {!deviceLocation.precisePermission ? ' Este aplicativo recebeu apenas localização aproximada; altere a permissão nas configurações do aparelho.' : ''}
        </Text>}
        <VenueMap key={venue.id} venue={venue} userLocation={deviceLocation.coordinates} />
        <Text style={[styles.mapCaption, { color: colors.textMuted }]}>Mapa © OpenStreetMap contributors. A prévia externa recebe apenas a região aproximada do celular; os pinos são desenhados no aparelho. {venue.mapReference ? `Referência de teste: ${venue.mapReference.label}. Este não é o endereço da quadra.` : `O marcador de ${venue.neighborhood} é ilustrativo.`}</Text>
        {deviceLocation.status !== 'checking' && deviceLocation.status !== 'loading' && <Pressable accessibilityRole="button" onPress={() => void deviceLocation.locate(!!deviceLocation.coordinates)} style={styles.locateButton}>
          <Text style={{ color: colors.primary, fontWeight: '700' }}>{deviceLocation.coordinates ? 'Atualizar minha localização' : 'Mostrar minha localização'}</Text>
        </Pressable>}
        <Pressable accessibilityRole="button" onPress={() => void openMap()} style={[styles.mapButton, { borderColor: colors.primary }]}><Text style={{ color: colors.primary, fontWeight: '800' }}>{deviceLocation.coordinates ? 'Ver rota no Google Maps ↗' : 'Abrir no Google Maps ↗'}</Text></Pressable>
        <View style={{margin:20}}><PrimaryButton secondary label="Ver avaliações da quadra" onPress={()=>router.push({pathname:'/venue/[id]/reviews',params:{id:venue.id}})}/></View>
        <Text style={[styles.disclaimer, { color: colors.textMuted }]}>Fotos ilustrativas. Preços e horários são confirmados pelo serviço.</Text>
      </ScrollView>}
    {!!venue && !loading && !loadError && <View style={[styles.footer, { backgroundColor: colors.background, borderTopColor: colors.border }]}>
      <PrimaryButton label="Ver horários disponíveis" onPress={() => router.push({ pathname: '/venue/[id]/slots', params: { id: venue.id, ...selection } })} />
    </View>}
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  container: { flex: 1 }, header: { paddingHorizontal: 20, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12 },
  back: { width: 44, height: 44, borderWidth: 1, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }, headerTitle: { flex: 1, fontWeight: '800', fontSize: 17 },
  favoriteButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  loading: { marginTop: 60 }, empty: { padding: 24, gap: 12 }, content: { paddingBottom: 40 }, gallery: { height: 250 }, photo: { height: 240, marginHorizontal: 8, borderRadius: 20 },
  title: { fontSize: 27, fontWeight: '800', marginHorizontal: 20, marginTop: 20 }, address: { marginHorizontal: 20, marginTop: 6 },
  rating: { marginHorizontal: 20, marginTop: 8, fontWeight: '800' },
  tags: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingTop: 15 }, tag: { padding: 10, borderRadius: 12, fontWeight: '700' },
  priceCard: { margin: 20, padding: 18, borderWidth: 1, borderRadius: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  price: { fontSize: 25, fontWeight: '900', marginTop: 4 }, perHour: { fontSize: 14, fontWeight: '500' },
  sectionTitle: { fontSize: 18, fontWeight: '800', marginHorizontal: 20, marginTop: 16, marginBottom: 8 },
  amenities: { marginHorizontal: 20 },
  mapLegend: { flexDirection: 'row', gap: 18, marginHorizontal: 20, marginBottom: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 12, height: 12, borderRadius: 6 },
  distance: { marginHorizontal: 20, marginBottom: 12, fontWeight: '700' },
  accuracy: { marginHorizontal: 20, marginBottom: 12, fontSize: 12 },
  mapCaption: { marginHorizontal: 20, marginTop: 8, fontSize: 12 },
  locateButton: { marginHorizontal: 20, minHeight: 44, justifyContent: 'center' },
  mapButton: { marginHorizontal: 20, marginTop: 12, borderWidth: 1, borderRadius: 15, padding: 15, alignItems: 'center' },
  disclaimer: { marginHorizontal: 20, marginTop: 20, fontSize: 12 },
  footer: { borderTopWidth: 1, paddingHorizontal: 20, paddingVertical: 12 },
});
