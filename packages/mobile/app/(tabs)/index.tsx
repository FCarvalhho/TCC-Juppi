import { bookingService, catalogService } from '@/src/features/integration/services';
import { HomeScreen } from '@/src/features/catalog/screens/HomeScreen';
import { Redirect } from 'expo-router';
import { useAuthSession } from '@/src/features/auth/session/AuthSessionProvider';

export default function HomeRoute() {
  const { account } = useAuthSession();
  if (account?.role === 'owner') return <Redirect href="/manager" />;
  return <HomeScreen catalogService={catalogService} bookingService={bookingService} />;
}
