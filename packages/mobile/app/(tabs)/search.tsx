import { catalogService, } from '@/src/features/integration/services';
import { CatalogScreen } from '@/src/features/catalog/screens/CatalogScreen';

export default function SearchRoute() {
  return <CatalogScreen service={catalogService} variant="search" />;
}
