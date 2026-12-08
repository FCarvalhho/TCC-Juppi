import { LocationAccessScreen } from '@/src/features/onboarding/screens/LocationAccessScreen';
import { readDeviceLocation } from '@/src/features/catalog/services/deviceLocationService';

export default function LocationAccessRoute() {
  return <LocationAccessScreen requestLocation={async () => (await readDeviceLocation({ requestPermission: true })).status === 'ready'} />;
}
