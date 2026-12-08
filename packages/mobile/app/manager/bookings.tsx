import { BusinessReservationsScreen } from '@/src/features/business/screens/BusinessReservationsScreen';
import { useBusinessWorkspace } from '@/src/features/business/providers/BusinessWorkspaceProvider';
export default function ManagerBookingsRoute() { return <BusinessReservationsScreen service={useBusinessWorkspace()} />; }
