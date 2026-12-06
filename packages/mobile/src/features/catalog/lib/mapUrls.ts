import type { Venue } from '../types/catalog';
import type { Coordinates } from './geo';
import type { MapBounds } from './mapViewport';

export function openStreetMapEmbedUrl(bounds: MapBounds): string {
  const bbox = [bounds.west, bounds.south, bounds.east, bounds.north].join(',');
  return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik`;
}

export function googleMapsSearchUrl(venue: Venue): string {
  const query = encodeURIComponent(venue.mapReference?.searchQuery ?? `${venue.neighborhood}, ${venue.city}`);
  return `https://www.google.com/maps/search/?api=1&query=${query}`;
}

export function googleMapsDirectionsUrl(venue: Venue, origin: Coordinates): string {
  const start = encodeURIComponent(`${origin.latitude},${origin.longitude}`);
  const destination = encodeURIComponent(venue.mapReference?.searchQuery ?? `${venue.neighborhood}, ${venue.city}`);
  return `https://www.google.com/maps/dir/?api=1&origin=${start}&destination=${destination}`;
}
