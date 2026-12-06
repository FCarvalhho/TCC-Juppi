import { BusinessVenuesScreen } from '@/src/features/business/screens/BusinessVenuesScreen';
import { useBusinessWorkspace } from '@/src/features/business/providers/BusinessWorkspaceProvider';
export default function ManagerVenuesRoute() { return <BusinessVenuesScreen service={useBusinessWorkspace()} />; }
