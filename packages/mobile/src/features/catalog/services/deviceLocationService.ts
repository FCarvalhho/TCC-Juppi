import * as Location from 'expo-location';
import type { Coordinates } from '../lib/geo';

type LocationResult =
  | { status: 'ready'; coordinates: Coordinates; recent: boolean; accuracyMeters: number | null; precisePermission: boolean }
  | { status: 'permission-required' | 'denied' | 'timeout' | 'error' };

export async function readDeviceLocation(options: { requestPermission: boolean; forceRefresh?: boolean; highAccuracy?: boolean }): Promise<LocationResult> {
  try {
    const currentPermission = await Location.getForegroundPermissionsAsync();
    const permission = currentPermission.status === 'granted' || !options.requestPermission
      ? currentPermission
      : await Location.requestForegroundPermissionsAsync();

    if (permission.status !== 'granted') {
      return { status: options.requestPermission ? 'denied' : 'permission-required' };
    }

    const precisePermission = permission.android
      ? permission.android.accuracy === 'fine'
      : permission.ios ? permission.ios.accuracy === 'full' : true;
    const recent = options.forceRefresh || options.highAccuracy ? null : await Location.getLastKnownPositionAsync({ maxAge: 5 * 60 * 1000 });
    if (recent) {
      return { status: 'ready', coordinates: { latitude: recent.coords.latitude, longitude: recent.coords.longitude }, recent: true, accuracyMeters: recent.coords.accuracy, precisePermission };
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const current = await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: options.highAccuracy ? Location.Accuracy.Highest : Location.Accuracy.Balanced, mayShowUserSettingsDialog: true }),
        new Promise<null>((resolve) => { timer = setTimeout(() => resolve(null), options.highAccuracy ? 15000 : 10000); }),
      ]);
      return current
        ? { status: 'ready', coordinates: { latitude: current.coords.latitude, longitude: current.coords.longitude }, recent: false, accuracyMeters: current.coords.accuracy, precisePermission }
        : { status: 'timeout' };
    } finally {
      if (timer) clearTimeout(timer);
    }
  } catch {
    return { status: 'error' };
  }
}
