import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { BusinessSetupScreen } from '@/src/features/business/screens/BusinessSetupScreen';
import { useBusinessWorkspace } from '@/src/features/business/providers/BusinessWorkspaceProvider';

export default function BusinessSetupRoute() {
  const { step, id } = useLocalSearchParams<{ step?: string; id?: string }>();
  const workspace = useBusinessWorkspace();
  const service = useMemo(() => workspace.form(id), [workspace, id]);
  return <BusinessSetupScreen step={step === '2' ? 2 : 1} venueId={id} service={service} />;
}
