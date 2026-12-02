import { BusinessDashboardScreen } from '@/src/features/business/screens/BusinessDashboardScreen';
import { useBusinessWorkspace } from '@/src/features/business/providers/BusinessWorkspaceProvider';
export default function ManagerHomeRoute() { return <BusinessDashboardScreen service={useBusinessWorkspace()} />; }
