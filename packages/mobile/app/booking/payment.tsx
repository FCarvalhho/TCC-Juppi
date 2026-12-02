import { bookingService, } from '@/src/features/integration/services';
import { useLocalSearchParams } from 'expo-router';
import { PaymentScreen } from '@/src/features/booking/screens/PaymentScreen';

export default function PaymentRoute() {
  const { draftId } = useLocalSearchParams<{ draftId: string }>();
  return <PaymentScreen draftId={draftId} service={bookingService} />;
}
