import { BusinessSubmitScreen } from '@/src/features/business/screens/BusinessSubmitScreen';
import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { useBusinessWorkspace } from '@/src/features/business/providers/BusinessWorkspaceProvider';

export default function BusinessSubmitRoute() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const workspace = useBusinessWorkspace();
  const service = useMemo(() => workspace.form(id), [workspace, id]);
  return <BusinessSubmitScreen service={service} />;
}
