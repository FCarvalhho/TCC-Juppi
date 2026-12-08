import { StyleSheet, View } from 'react-native';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { BRAND_COLORS } from '@/src/theme/palette';
import type { MapPoint } from '../lib/mapViewport';

export function MapMarkers({ venue, user }: { venue: MapPoint; user: MapPoint | null }) {
  const { mode } = useAppTheme();
  return <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    <View style={[styles.marker, { left: venue.left - 9, top: venue.top - 9, backgroundColor: BRAND_COLORS.orange }]} />
    {user && <View style={[styles.marker, { left: user.left - 9, top: user.top - 9,
      backgroundColor: mode === 'dark' ? BRAND_COLORS.sky : BRAND_COLORS.blue }]} />}
  </View>;
}

const styles = StyleSheet.create({
  marker: { position: 'absolute', width: 18, height: 18, borderRadius: 9, borderWidth: 3, borderColor: '#FFFFFF', elevation: 3 },
});
