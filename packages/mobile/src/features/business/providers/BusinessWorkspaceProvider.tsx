import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useAuthSession } from '../../auth/session/AuthSessionProvider';
import type { OwnerWorkspaceService, WorkspaceServiceFactory } from '../types/workspace';

const WorkspaceContext = createContext<OwnerWorkspaceService | null>(null);
export function BusinessWorkspaceProvider({ serviceFactory, children }: { serviceFactory: WorkspaceServiceFactory; children: ReactNode }) {
  const { account } = useAuthSession();
  const service = useMemo(() => account?.role === 'owner' ? serviceFactory(account) : null, [account, serviceFactory]);
  return <WorkspaceContext.Provider value={service}>{children}</WorkspaceContext.Provider>;
}
export function useBusinessWorkspace(): OwnerWorkspaceService {
  const service = useContext(WorkspaceContext);
  if (!service) throw new Error('O workspace exige uma sessão de gestor.');
  return service;
}
