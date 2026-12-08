import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { displayDate, localDate } from '@/src/features/booking/lib/date';
import type { Booking, BookingService } from '@/src/features/booking/types/booking';
import { CatalogHeader } from '../components/CatalogHeader';
import { CatalogPromo } from '../components/CatalogPromo';
import { VenueCard } from '../components/VenueCard';
import { distanceKm } from '../lib/geo';
import { useCatalog } from '../hooks/useCatalog';
import type { CatalogService } from '../types/catalog';

export function HomeScreen({ catalogService, bookingService }: { catalogService: CatalogService; bookingService: BookingService }) {
  const router = useRouter();
  const { colors, mode } = useAppTheme();
  const catalog = useCatalog(catalogService);
  const [nextBooking, setNextBooking] = useState<Booking | null>(null);
  const [bookingLoading, setBookingLoading] = useState(true);
  const [bookingError, setBookingError] = useState(false);

  useFocusEffect(useCallback(() => {
    let active = true;
    setBookingLoading(true);
    bookingService.list().then(items => {
      if (!active) return;
      const next = items.filter(item => ['confirmed', 'pending'].includes(item.status) && item.date >= localDate())
        .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`))[0] ?? null;
      setNextBooking(next);
      setBookingError(false);
    }).catch(() => { if (active) { setNextBooking(null); setBookingError(true); } })
      .finally(() => { if (active) setBookingLoading(false); });
    return () => { active = false; };
  }, [bookingService]));

  const today = catalog.filtered.filter(venue => venue.availableToday && !venue.availabilityUnavailable).slice(0, 3);
  const suggestions = today.length ? today : catalog.filtered.slice(0, 3);
  const nearby = catalog.location ? catalog.filtered.filter(venue => !suggestions.some(item => item.id === venue.id))
    .sort((a, b) => distanceKm(catalog.location!, a) - distanceKm(catalog.location!, b)).slice(0, 3) : [];
  const openVenue = (id: string) => router.push({ pathname: '/venue/[id]', params: { id } });
  const openSearch = () => router.push('/(tabs)/search');
  const openBookings = () => router.push('/account/purchases');

  return <SafeAreaView edges={['top']} style={[styles.container, { backgroundColor: colors.background }]}>
    <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
    <ScrollView contentContainerStyle={styles.content}>
      <CatalogHeader />
      <Text style={[styles.eyebrow, { color: colors.primary }]}>SEU ESPORTE, DO SEU JEITO</Text>
      <Text style={[styles.title, { color: colors.text }]}>Seu próximo jogo começa aqui.</Text>
      <Text style={[styles.subtitle, { color: colors.textMuted }]}>Descubra uma quadra e acompanhe sua próxima partida.</Text>

      <Pressable accessibilityRole="button" onPress={openSearch} style={[styles.searchAction, { backgroundColor: colors.primary }]}>
        <Text style={[styles.searchActionText, { color: colors.background }]}>Explorar todas as quadras  →</Text>
      </Pressable>

      <View style={[styles.bookingCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.sectionHeading}><Text style={[styles.sectionTitle, { color: colors.text }]}>Próxima reserva</Text>
          <Pressable accessibilityRole="button" onPress={openBookings}><Text style={[styles.link, { color: colors.primary }]}>Ver todas  →</Text></Pressable></View>
        {bookingLoading ? <ActivityIndicator color={colors.primary} /> : bookingError
          ? <Text style={[styles.muted, { color: colors.textMuted }]}>Não foi possível consultar suas reservas agora.</Text>
          : nextBooking ? <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/booking/confirmation/[id]', params: { id: nextBooking.id } })}>
            <Text style={[styles.bookingName, { color: colors.text }]}>{nextBooking.venueName}</Text>
            <Text style={[styles.muted, { color: colors.textMuted }]}>{displayDate(nextBooking.date)} · {nextBooking.time} · {nextBooking.statusLabel ?? (nextBooking.status === 'pending' ? 'Pagamento pendente' : 'Confirmada')}</Text>
            <Text style={[styles.link, { color: colors.primary }]}>Acompanhar reserva  →</Text>
          </Pressable> : <Text style={[styles.muted, { color: colors.textMuted }]}>Sua próxima partida vai aparecer aqui.</Text>}
      </View>

      <CatalogPromo availableVenue={today[0]} onOpenVenue={openVenue} onSearch={openSearch} onBookings={openBookings} />

      <View style={[styles.sectionHeading, styles.venuesHeading]}><View><Text style={[styles.sectionTitle, { color: colors.text }]}>{today.length ? 'Para jogar hoje' : 'Quadras para descobrir'}</Text>
        <Text style={[styles.muted, { color: colors.textMuted }]}>{today.length ? 'Horários disponíveis hoje' : 'Escolha seu próximo espaço'}</Text></View>
        <Pressable accessibilityRole="button" onPress={openSearch}><Text style={[styles.link, { color: colors.primary }]}>Ver todas  →</Text></Pressable></View>
      {catalog.loading ? <ActivityIndicator color={colors.primary} style={styles.loading} /> : catalog.error ? <View style={styles.feedback}>
        <Text accessibilityRole="alert" style={{ color: colors.error }}>{catalog.error}</Text>
        <Pressable accessibilityRole="button" onPress={() => void catalog.reload()}><Text style={[styles.link, { color: colors.primary }]}>Tentar novamente</Text></Pressable>
      </View> : suggestions.length ? suggestions.map(venue => <VenueCard key={venue.id} venue={venue} location={catalog.location} onPress={() => openVenue(venue.id)} />)
        : <Text style={[styles.muted, { color: colors.textMuted }]}>Nenhuma quadra disponível no momento. Consulte a Busca para ver outras opções.</Text>}
      {!!catalog.notice && <Text accessibilityRole="alert" style={[styles.muted, { color: colors.textMuted }]}>{catalog.notice}</Text>}

      <View style={[styles.nearbyCard, { backgroundColor: colors.surfaceMuted }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Perto de você</Text>
        <Text style={[styles.muted, { color: colors.textMuted }]}>Veja espaços na sua região quando permitir a localização.</Text>
        {!catalog.location && <Pressable accessibilityRole="button" disabled={catalog.locating} onPress={() => void catalog.useCurrentLocation()}>
          <Text style={[styles.link, { color: colors.primary }]}>{catalog.locating ? 'Localizando...' : 'Usar minha localização  →'}</Text>
        </Pressable>}
        {!!catalog.locationMessage && <Text style={[styles.muted, { color: colors.textMuted }]}>{catalog.locationMessage}</Text>}
      </View>
      {nearby.map(venue => <VenueCard key={venue.id} venue={venue} location={catalog.location} onPress={() => openVenue(venue.id)} />)}
      {catalog.location && !nearby.length && !catalog.loading && <Text style={[styles.muted, { color: colors.textMuted }]}>{suggestions.length ? 'Os espaços próximos estão na seção acima.' : 'Não há espaços próximos nesta região.'}</Text>}
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 36 },
  eyebrow: { fontSize: 11, fontWeight: '900', letterSpacing: 1.1, marginTop: 18, marginBottom: 8 },
  title: { fontSize: 28, fontWeight: '900', lineHeight: 34, letterSpacing: -0.8 },
  subtitle: { fontSize: 14, lineHeight: 21, marginTop: 8 },
  searchAction: { minHeight: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginTop: 20 },
  searchActionText: { fontSize: 15, fontWeight: '800' },
  bookingCard: { borderWidth: 1, borderRadius: 20, padding: 16, marginTop: 22, gap: 10 },
  sectionHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  sectionTitle: { fontSize: 19, fontWeight: '800' },
  link: { fontSize: 12, fontWeight: '800', marginTop: 8 },
  muted: { fontSize: 12, lineHeight: 18, marginTop: 4 },
  bookingName: { fontSize: 16, fontWeight: '800' },
  venuesHeading: { marginTop: 28, marginBottom: 14 },
  loading: { marginVertical: 26 },
  feedback: { gap: 10, marginBottom: 20 },
  nearbyCard: { borderRadius: 18, padding: 18, gap: 6, marginTop: 22, marginBottom: 12 },
});
