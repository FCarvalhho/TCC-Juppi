import { useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type ImageSourcePropType } from 'react-native';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import type { Venue } from '../types/catalog';

type Promotion = { title: string; description: string; action: string; image: ImageSourcePropType; onPress: () => void };

export function CatalogPromo({ availableVenue, onOpenVenue, onSearch, onBookings }: {
  availableVenue?: Venue; onOpenVenue: (id: string) => void; onSearch: () => void; onBookings: () => void;
}) {
  const { colors } = useAppTheme();
  const { width } = useWindowDimensions();
  const [active, setActive] = useState(0);
  const carousel = useRef<ScrollView>(null);
  const cardWidth = Math.min(width - 64, 340);
  const cardStep = cardWidth + 12;
  const promotions: Promotion[] = [
    availableVenue ? { title: 'Hoje tem jogo', description: availableVenue.name, action: 'Ver horários',
      image: availableVenue.photos[0], onPress: () => onOpenVenue(availableVenue.id) }
      : { title: 'Seu próximo jogo começa aqui', description: 'Encontre uma quadra para jogar.', action: 'Explorar quadras',
        image: require('../../../../assets/images/catalog/football-day.jpg'), onPress: onSearch },
    { title: 'Experimente outro esporte', description: 'Descubra modalidades e espaços no Juppi.', action: 'Explorar esportes',
      image: require('../../../../assets/images/catalog/beach-tennis.jpg'), onPress: onSearch },
    { title: 'Tudo no seu ritmo', description: 'Acompanhe seus próximos jogos em um só lugar.', action: 'Minhas reservas',
      image: require('../../../../assets/images/catalog/volleyball.jpg'), onPress: onBookings },
  ];
  return <View style={styles.section}>
    <Text style={[styles.heading, { color: colors.text }]}>Destaques para você</Text>
    <ScrollView ref={carousel} horizontal showsHorizontalScrollIndicator={false} decelerationRate="fast" snapToInterval={cardStep}
      style={{ width: cardWidth + 24 }}
      scrollEventThrottle={16}
      onScroll={event => setActive(Math.max(0, Math.min(promotions.length - 1, Math.round(event.nativeEvent.contentOffset.x / cardStep))))}
      contentContainerStyle={styles.track}>
      {promotions.map((promotion, index) => <Pressable key={promotion.title} accessibilityRole="button"
        accessibilityLabel={`${index + 1} de ${promotions.length}. ${promotion.title}. ${promotion.action}`}
        onPress={promotion.onPress} style={({ pressed }) => [styles.card, { width: cardWidth, backgroundColor: colors.primary, opacity: pressed ? 0.88 : 1 }]}>
        <View style={styles.copy}>
          <Text style={[styles.kicker, { color: colors.background }]}>JUPPI EM MOVIMENTO</Text>
          <Text numberOfLines={2} style={[styles.title, { color: colors.background }]}>{promotion.title}</Text>
          <Text numberOfLines={2} style={[styles.description, { color: colors.background }]}>{promotion.description}</Text>
          <Text style={[styles.link, { color: colors.background }]}>{promotion.action}  →</Text>
        </View>
        <Image source={promotion.image} resizeMode="cover" accessibilityLabel="Imagem ilustrativa do destaque" style={styles.image} />
      </Pressable>)}
    </ScrollView>
    <View style={[styles.dots, { width: cardWidth + 24 }]}>
      {promotions.map((promotion, index) => <Pressable key={promotion.title} accessibilityRole="button"
        accessibilityLabel={`Mostrar destaque ${index + 1} de ${promotions.length}: ${promotion.title}`}
        accessibilityState={{ selected: index === active }}
        onPress={() => { setActive(index); carousel.current?.scrollTo({ x: index * cardStep, animated: true }); }}
        style={styles.dotButton}>
        <View style={[styles.dot, { backgroundColor: index === active ? colors.primary : colors.border, width: index === active ? 18 : 7 }]} />
      </Pressable>)}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  section: { marginTop: 24 },
  heading: { fontSize: 19, fontWeight: '800', marginBottom: 13 },
  track: { paddingRight: 24, gap: 12 },
  card: { height: 170, borderRadius: 22, overflow: 'hidden', flexDirection: 'row' },
  copy: { flex: 1, justifyContent: 'center', padding: 17, zIndex: 1 },
  kicker: { fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  title: { fontSize: 18, fontWeight: '900', lineHeight: 22, marginTop: 7 },
  description: { fontSize: 11, lineHeight: 15, marginTop: 5 },
  link: { fontSize: 12, fontWeight: '800', marginTop: 11 },
  image: { width: '38%', height: '100%' },
  dots: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 3 },
  dotButton: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  dot: { height: 7, borderRadius: 4 },
});
