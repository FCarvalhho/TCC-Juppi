import { catalogService, } from '@/src/features/integration/services';
import { CatalogScreen } from '@/src/features/catalog/screens/CatalogScreen';
import { Redirect } from 'expo-router';
import { useAuthSession } from '@/src/features/auth/session/AuthSessionProvider';

export default function HomeRoute() {
  const { account } = useAuthSession();
  if (account?.role === 'owner') return <Redirect href="/manager" />;
  return <CatalogScreen service={catalogService} />;
}
