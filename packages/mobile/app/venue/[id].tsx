import { catalogService, } from '@/src/features/integration/services';
import { useLocalSearchParams } from 'expo-router';
import { VenueDetailScreen } from '@/src/features/catalog/screens/VenueDetailScreen';

export default function VenueRoute() {
  const { id, inicio, fim, sport } = useLocalSearchParams<{ id: string; inicio?:string;fim?:string;sport?:string }>();
  return <VenueDetailScreen id={id} service={catalogService} selection={{inicio,fim,sport}} />;
}
