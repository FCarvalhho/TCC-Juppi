import { bookingService, } from '@/src/features/integration/services';
import { useLocalSearchParams } from 'expo-router';
import { ConfirmationScreen } from '@/src/features/booking/screens/ConfirmationScreen';

export default function ConfirmationRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ConfirmationScreen id={id} service={bookingService} />;
}
