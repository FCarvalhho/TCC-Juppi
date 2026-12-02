import { routes, type PerfilResponse } from './contracts.ts';
import type { FieldError } from './validation.ts';
export class LiveError extends Error{status:number;fields:FieldError[];constructor(message:string,status=0,fields:FieldError[]=[]){super(message);this.status=status;this.fields=fields;}}
export type LiveSession={profile:PerfilResponse;accessToken?:string;csrfToken?:string;expiresAt:string};
export type LiveTransport={base:string;getToken:()=>Promise<string|null>;saveToken:(token:string)=>Promise<void>;clearToken:()=>Promise<void>};
export function createLiveClient(config:LiveTransport){
 let csrf:string|undefined;
 let generation=0;
 const expiredListeners=new Set<()=>void>();
 async function expire(expected:number){if(expected!==generation)return;generation++;csrf=undefined;for(const notify of expiredListeners)notify();await config.clearToken();}
 async function request<T>(path:string,method='GET',body?:unknown,key?:string):Promise<T>{
  const expected=generation;const token=await config.getToken();const headers:Record<string,string>={Accept:'application/json'};
  if(token)headers.Authorization=`Bearer ${token}`;if(csrf&&method!=='GET')headers['X-CSRF-Token']=csrf;if(key)headers['Idempotency-Key']=key;
  const multipart=typeof FormData!=='undefined'&&body instanceof FormData;
  if(body!==undefined&&!multipart)headers['Content-Type']='application/json';
  let response:Response;
  try{response=await fetch(config.base+path,{method,headers,credentials:'include',body:body===undefined?undefined:multipart?body as FormData:JSON.stringify(body),signal:AbortSignal.timeout(20000)});}catch{throw new LiveError('Não foi possível conectar. Confira sua rede e tente novamente.');}
  if(response.status===401&&path!=='/auth/login')await expire(expected);
  if(expected!==generation&&response.status!==401)throw new LiveError('Sua sessão mudou. Entre novamente.',401);
  let payload:{data:T;error?:{message:string;fields?:FieldError[]}};try{payload=await response.json();}catch{throw new LiveError('Resposta inválida do serviço.',response.status);}
  if(!response.ok||payload.error){throw new LiveError(payload.error?.message??'Não foi possível concluir.',response.status,payload.error?.fields);}
  return payload.data;
 }
 return {
  onSessionExpired(listener:()=>void){expiredListeners.add(listener);return ()=>{expiredListeners.delete(listener);};},
  async session(){const s=await request<LiveSession>('/auth/session');csrf=s.csrfToken;return s.profile;},
  async login(body:unknown){generation++;const s=await request<LiveSession>('/auth/login','POST',body);csrf=s.csrfToken;if(s.accessToken)await config.saveToken(s.accessToken);return s.profile;},
  async logout(){try{await request('/auth/logout','POST');}finally{csrf=undefined;await config.clearToken();}},
  async operationKey(){return (await request<{key:string}>('/auth/operation-key')).key;},
  async call<T=unknown>(id:string,options:{params?:Record<string,string>;query?:Record<string,unknown>;body?:unknown;key?:string}={}):Promise<T>{
   const route=routes.find(r=>r.id===id);if(!route)throw new LiveError('Operação não disponível.');
   let path=route.path;for(const [name,value]of Object.entries(options.params??{}))path=path.replace(`{${name}}`,encodeURIComponent(value));
   if(path.includes('{'))throw new LiveError('Selecione um registro antes de continuar.');
   const query=new URLSearchParams();for(const [k,v]of Object.entries(options.query??{}))if(v!==undefined&&v!==null&&v!=='')query.set(k,String(v));
   return request<T>('/core'+path+(query.size?'?'+query:''),route.method,options.body,options.key);
  },
  async photo():Promise<string>{const expected=generation;const token=await config.getToken();const res=await fetch(config.base+'/core/usuarios/eu/atleta/foto',{credentials:'include',headers:token?{Authorization:`Bearer ${token}`}:{}});if(res.status===401)await expire(expected);if(!res.ok)throw new LiveError('Foto indisponível.',res.status);const blob=await res.blob();return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new LiveError('Não foi possível ler a foto.'));reader.readAsDataURL(blob);});}
 };
}
