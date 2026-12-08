import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { CATEGORY_LABELS, type Venue } from '../types/catalog';
import { distanceKm, type Coordinates } from '../lib/geo';

type Props = {
  venue: Venue;
  location: Coordinates | null;
  onPress: () => void;
  variant?: 'featured' | 'list';
  favorite?: boolean;
  onToggleFavorite?: () => void;
};

export function VenueCard({ venue, location, onPress, variant = 'list' }: Props) {
  const { colors } = useAppTheme();
  const featured = variant === 'featured';
  const distance = location ? `${distanceKm(location, venue).toFixed(1)} km de você` : null;
  const availability = venue.availabilityUnavailable?'Consultar horários':venue.availableToday ? 'Horários hoje' : 'Sem horário hoje';

  return <View style={[styles.card, featured ? styles.featuredCard : styles.listCard,
    { backgroundColor: colors.surface, borderColor: colors.border }]}>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Ver ${venue.name}, ${venue.neighborhood}, ${venue.city}, a partir de R$ ${venue.pricePerHour} por ${venue.unit==='POR_SESSAO'?'sessão':'hora'}, ${availability.toLowerCase()}`}
      onPress={onPress}
      style={({ pressed }) => [styles.mainAction, featured ? styles.featuredAction : styles.listAction, { opacity: pressed ? 0.86 : 1 }]}
    >
    <View style={featured ? styles.featuredImageWrap : styles.listImageWrap}>
      <Image source={venue.photos[0]} style={styles.photo} resizeMode="cover" accessibilityLabel={`Imagem de ${venue.name}`} />
      {featured && <View style={[styles.imageBadge, { backgroundColor: colors.surface }]}>
        <Text style={[styles.badgeText, { color: venue.availableToday ? colors.success : colors.textMuted }]}>{availability}</Text>
      </View>}
    </View>
    <View style={[styles.body, featured ? styles.featuredBody : styles.listBody]}>
      <Text style={[styles.name, featured && styles.featuredName, { color: colors.text }]} numberOfLines={2}>{venue.name}</Text>
      <Text style={[styles.address, { color: colors.textMuted }]} numberOfLines={1}>{venue.neighborhood} · {venue.city}</Text>
      <Text style={[styles.rating, { color: colors.text }]}>{venue.reputationUnavailable?'Avaliações indisponíveis':`★ ${venue.rating.toFixed(1)} (${venue.reviewCount} avaliações)`}</Text>
      {distance && <Text style={[styles.distance, { color: colors.textMuted }]} numberOfLines={1}>⌖ {distance}</Text>}
      <View style={styles.tags}>
        {venue.categories.map((category) => <Text key={category} style={[styles.tag, { backgroundColor: colors.surfaceMuted, color: colors.primary }]}>{CATEGORY_LABELS[category]??category}</Text>)}
      </View>
      <View style={styles.footer}>
        <View style={[styles.pricePill, { borderColor: colors.primary }]}>
          <Text style={[styles.price, { color: colors.primary }]}>R$ {venue.pricePerHour}<Text style={styles.perHour}> / {venue.unit==='POR_SESSAO'?'sessão':'hora'}</Text></Text>
        </View>
        {!featured && <Text style={[styles.listAvailability, { color: venue.availableToday ? colors.success : colors.textMuted }]} numberOfLines={1}>{venue.availabilityUnavailable?'Consultar':venue.availableToday ? 'Hoje' : 'Indisponível'}</Text>}
      </View>
    </View>
    </Pressable>
  </View>;
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 22, overflow: 'hidden' },
  featuredCard: { width: 156, marginRight: 12 },
  listCard: { minHeight: 172, marginBottom: 12 },
  mainAction: { flex: 1 },
  featuredAction: { flexDirection: 'column' },
  listAction: { flexDirection: 'row' },
  featuredImageWrap: { height: 120 },
  listImageWrap: { width: 112, alignSelf: 'stretch' },
  photo: { width: '100%', height: '100%' },
  imageBadge: { position: 'absolute', top: 10, left: 10, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 6 },
  favorite: { position: 'absolute', top: 9, width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center', zIndex: 2 },
  featuredFavorite: { right: 9 },
  listFavorite: { left: 59 },
  badgeText: { fontSize: 11, fontWeight: '700' },
  body: { minWidth: 0, gap: 6 },
  featuredBody: { padding: 12, minHeight: 171 },
  listBody: { flex: 1, padding: 12 },
  name: { fontSize: 16, fontWeight: '800' },
  featuredName: { fontSize: 18 },
  address: { fontSize: 12 },
  rating: { fontSize: 12, fontWeight: '800' },
  distance: { fontSize: 12 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  tag: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 9, fontSize: 11, fontWeight: '700' },
  footer: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginTop: 'auto' },
  pricePill: { borderWidth: 1.5, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 6 },
  price: { fontSize: 14, fontWeight: '800' },
  perHour: { fontSize: 11, fontWeight: '600' },
  listAvailability: { flexShrink: 1, fontSize: 10, fontWeight: '700' },
});
