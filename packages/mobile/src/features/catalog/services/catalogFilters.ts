import { distanceKm, type Coordinates } from '../lib/geo';
import { CATEGORY_LABELS, type SportCategory, type Venue } from '../types/catalog';

export type CatalogSort = 'recommended' | 'price-low' | 'price-high' | 'distance';
export type CatalogCriteria = {
  query: string; neighborhood: string; category: SportCategory | null; availableOnly: boolean;
  maxPrice: number | null; sort: CatalogSort; location: Coordinates | null; radiusKm: number;
};

function normalize(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').replace(/[-_]+/g, ' ').trim();
}

export function filterVenues(venues: Venue[], criteria: CatalogCriteria): Venue[] {
  const query = normalize(criteria.query);
  const neighborhood = normalize(criteria.neighborhood);
  const result = venues.filter(venue => {
    const text = normalize([venue.name, venue.neighborhood, venue.city,
      ...venue.categories.flatMap(category => [category, CATEGORY_LABELS[category] ?? category])].join(' '));
    return (!query || text.includes(query))
      && (!neighborhood || normalize(venue.neighborhood).includes(neighborhood))
      && (!criteria.category || venue.categories.includes(criteria.category))
      && (!criteria.availableOnly || (venue.availableToday && !venue.availabilityUnavailable))
      && (criteria.maxPrice === null || venue.pricePerHour <= criteria.maxPrice)
      && (!criteria.location || distanceKm(criteria.location, venue) <= criteria.radiusKm);
  });
  const recommended = (a: Venue, b: Venue) => Number(b.availableToday) - Number(a.availableToday)
    || a.pricePerHour - b.pricePerHour || a.name.localeCompare(b.name, 'pt-BR') || a.id.localeCompare(b.id);
  return result.sort((a, b) => criteria.sort === 'price-high' ? b.pricePerHour - a.pricePerHour || recommended(a, b)
    : criteria.sort === 'price-low' ? a.pricePerHour - b.pricePerHour || recommended(a, b)
      : criteria.sort === 'distance' && criteria.location ? distanceKm(criteria.location, a) - distanceKm(criteria.location, b) || recommended(a, b)
        : recommended(a, b));
}

export function catalogSections(venues: Venue[], home: boolean) {
  const featured = home ? venues.filter(venue => venue.availableToday && !venue.availabilityUnavailable).slice(0, 2) : [];
  const ids = new Set(featured.map(venue => venue.id));
  return { featured, others: venues.filter(venue => !ids.has(venue.id)) };
}
