import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { openStreetMapEmbedUrl } from '../lib/mapUrls';
import { mapViewport } from '../lib/mapViewport';
import type { Coordinates } from '../lib/geo';
import type { Venue } from '../types/catalog';
import { MapMarkers } from './MapMarkers';

export function VenueMap({ venue, userLocation }: { venue: Venue; userLocation: Coordinates | null }) {
  const [width, setWidth] = useState(0);
  const viewport = width > 0 ? mapViewport(venue, userLocation, width, 250) : null;
  return <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={styles.frame}>
    {viewport && <>
      <iframe title={`Mapa de ${venue.mapReference?.label ?? venue.neighborhood}`}
        src={openStreetMapEmbedUrl(viewport.bounds)} style={{ border: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />
      <MapMarkers venue={viewport.venuePoint} user={viewport.userPoint} />
    </>}
  </View>;
}

const styles = StyleSheet.create({ frame: { marginHorizontal: 20, height: 250, borderRadius: 20, overflow: 'hidden' } });
