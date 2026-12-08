import { useEffect, useState } from 'react';
import type { Coordinates } from '../lib/geo';
import { readDeviceLocation } from '../services/deviceLocationService';

type LocationStatus = 'checking' | 'permission-required' | 'loading' | 'ready' | 'denied' | 'timeout' | 'error';

export function useVenueLocation() {
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);
  const [accuracyMeters, setAccuracyMeters] = useState<number | null>(null);
  const [recent, setRecent] = useState(false);
  const [precisePermission, setPrecisePermission] = useState(true);
  const [status, setStatus] = useState<LocationStatus>('checking');

  useEffect(() => {
    let active = true;
    void readDeviceLocation({ requestPermission: false, highAccuracy: true }).then((result) => {
      if (!active) return;
      if (result.status === 'ready') {
        setCoordinates(result.coordinates);
        setRecent(result.recent);
        setAccuracyMeters(result.accuracyMeters);
        setPrecisePermission(result.precisePermission);
      }
      setStatus(result.status);
    });
    return () => { active = false; };
  }, []);

  async function locate(forceRefresh = false) {
    setStatus('loading');
    const result = await readDeviceLocation({ requestPermission: true, forceRefresh, highAccuracy: true });
    if (result.status === 'ready') {
      setCoordinates(result.coordinates);
        setRecent(result.recent);
      setAccuracyMeters(result.accuracyMeters);
      setPrecisePermission(result.precisePermission);
    }
    setStatus(result.status);
  }

  return { coordinates, recent, accuracyMeters, precisePermission, status, locate };
}
