import { bookingService, catalogService, } from '@/src/features/integration/services';
import { useLocalSearchParams } from 'expo-router';
import { SlotSelectionScreen } from '@/src/features/booking/screens/SlotSelectionScreen';

export default function SlotsRoute() {
  const { id, inicio, fim, sport } = useLocalSearchParams<{ id: string;inicio?:string;fim?:string;sport?:string }>();
  return <SlotSelectionScreen venueId={id} catalog={catalogService} bookings={bookingService} selection={{inicio,fim,sport}} />;
}
