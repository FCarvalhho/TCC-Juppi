import { bookingService, } from '@/src/features/integration/services';
import { useLocalSearchParams } from 'expo-router';
import { CheckoutScreen } from '@/src/features/booking/screens/CheckoutScreen';

export default function CheckoutRoute() {
  const { draftId } = useLocalSearchParams<{ draftId: string }>();
  return <CheckoutScreen draftId={draftId} service={bookingService} />;
}
