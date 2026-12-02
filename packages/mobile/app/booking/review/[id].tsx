import { bookingService, } from '@/src/features/integration/services';
import { useLocalSearchParams } from 'expo-router';
import { ReviewScreen } from '@/src/features/booking/screens/ReviewScreen';

export default function ReviewRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ReviewScreen id={id} service={bookingService} />;
}
