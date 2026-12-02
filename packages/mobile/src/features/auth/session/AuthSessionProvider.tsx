import { api } from '../../live/api';
import { currentAccount,clearIntegrationSession } from '../../integration/services';
import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { AuthAccount } from '../types/auth';
import { sessionService } from './sessionService';

type AuthSession = {
  account: AuthAccount | null;
  signIn: (account: AuthAccount) => void;
  selectRole:(role:'athlete'|'owner')=>Promise<void>;
  forgetSession:()=>Promise<void>;
  signOut: () => Promise<void>;
};

const AuthSessionContext = createContext<AuthSession | null>(null);

export function AuthSessionProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<AuthAccount | null>(null);

  useEffect(()=>{let active=true;let invalidated=false;const unsubscribe=api.onSessionExpired(()=>{invalidated=true;clearIntegrationSession();setAccount(null);});currentAccount().then(a=>{if(active&&!invalidated)setAccount(a);}).catch(()=>{});return()=>{active=false;unsubscribe();};},[]);
  async function signOut() {
    await api.logout();
    clearIntegrationSession();
    await sessionService.clear();
    setAccount(null);
  }

  async function selectRole(role:'athlete'|'owner'){const p=await api.session();if(!p.papeis?.includes(role==='athlete'?'ATLETA':'PROPRIETARIO'))throw new Error('Ative esse perfil em Perfis e interesses antes de continuar.');setAccount({email:p.email??'',name:(role==='athlete'?p.nomeAtleta:p.razaoSocial)??p.email??'Minha conta',role});}
  async function forgetSession(){clearIntegrationSession();await sessionService.clear();setAccount(null);}
  return <AuthSessionContext.Provider value={{ account, signIn: setAccount, signOut, selectRole, forgetSession }}>
    {children}
  </AuthSessionContext.Provider>;
}

export function useAuthSession(): AuthSession {
  const session = useContext(AuthSessionContext);
  if (!session) throw new Error('AuthSessionProvider não foi configurado.');
  return session;
}
