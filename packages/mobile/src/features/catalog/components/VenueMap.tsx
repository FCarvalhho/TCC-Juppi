import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { openStreetMapEmbedUrl } from '../lib/mapUrls';
import { mapViewport } from '../lib/mapViewport';
import type { Coordinates } from '../lib/geo';
import type { Venue } from '../types/catalog';
import { MapMarkers } from './MapMarkers';

export function VenueMap({ venue, userLocation }: { venue: Venue; userLocation: Coordinates | null }) {
  const { colors } = useAppTheme();
  const [failed, setFailed] = useState(false);
  const [width, setWidth] = useState(0);
  const height = 250;
  const viewport = width > 0 ? mapViewport(venue, userLocation, width, height) : null;

  return <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={[styles.frame, { backgroundColor: colors.surfaceMuted }]}>
    {failed ? <View style={styles.fallback}>
      <Text style={[styles.fallbackTitle, { color: colors.text }]}>{venue.mapReference?.label ?? venue.neighborhood}</Text>
      <Text style={[styles.fallbackText, { color: colors.textMuted }]}>A prévia não carregou. Você pode abrir a região no Google Maps.</Text>
    </View> : viewport && <>
      <View pointerEvents="none" style={styles.map}>
        <WebView
          source={{ uri: openStreetMapEmbedUrl(viewport.bounds) }}
          style={styles.map}
          startInLoadingState
          renderLoading={() => <ActivityIndicator color={colors.primary} style={styles.loading} />}
          onError={() => setFailed(true)}
          onHttpError={() => setFailed(true)}
        />
      </View>
      <MapMarkers venue={viewport.venuePoint} user={viewport.userPoint} />
    </>}
  </View>;
}

const styles = StyleSheet.create({
  frame: { marginHorizontal: 20, height: 250, borderRadius: 20, overflow: 'hidden' },
  map: { flex: 1 },
  loading: { position: 'absolute', alignSelf: 'center', top: 110 },
  fallback: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 18 },
  fallbackTitle: { fontSize: 18, fontWeight: '700', marginBottom: 6 },
  fallbackText: { textAlign: 'center' },
});
