import type { LoginCredentials } from '../../types/api';
import { ApiClientError } from '../../lib/apiClient';
import { api } from '../live/api';
import { LiveError } from '../live/client';
import { account } from '../integration/domain';
async function authenticate(credentials?: LoginCredentials) {
 try {
  const profile = credentials ? await api.login({email:credentials.email.trim().toLowerCase(),senha:credentials.password}) : await api.session();
  const current=account(profile);
  if(current.role==='athlete'){if(credentials)await api.logout();throw new ApiClientError('O acesso de atletas está disponível no aplicativo mobile.',403,'BACKEND_ERROR');}
  return current;
 }catch(error){if(error instanceof LiveError)throw new ApiClientError(error.message,error.status,'BACKEND_ERROR');throw error;}
}
export const authService={session:(_signal?:AbortSignal)=>{_signal?.throwIfAborted();return authenticate();},login:(credentials:LoginCredentials)=>authenticate(credentials),logout:()=>api.logout()};
