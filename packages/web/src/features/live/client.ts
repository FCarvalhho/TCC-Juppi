import { routes, type PerfilResponse } from './contracts.ts';
import { catalogPhotoRoutes } from '../../../../shared/catalogPhotos.ts';
import type { FieldError } from './validation.ts';
export class LiveError extends Error{status:number;fields:FieldError[];constructor(message:string,status=0,fields:FieldError[]=[]){super(message);this.status=status;this.fields=fields;}}
export type LiveSession={profile:PerfilResponse;accessToken?:string;csrfToken?:string;expiresAt:string};
export type LiveTransport={base:string;getToken:()=>Promise<string|null>;saveToken:(token:string)=>Promise<void>;clearToken:()=>Promise<void>};
export function createLiveClient(config:LiveTransport){
 let csrf:string|undefined;
 let generation=0;
 let logoutTask:Promise<void>|undefined;
 let tokenWrites:Promise<void>=Promise.resolve();
 const pending=new Set<AbortController>();
 const expiredListeners=new Set<()=>void>();
 const changed=()=>new LiveError('Sua sessão mudou. Entre novamente.',401);
 function assertCurrent(expected:number){if(expected!==generation)throw changed();}
 function advance(){generation++;csrf=undefined;for(const controller of pending)controller.abort();pending.clear();return generation;}
 function writeToken(action:()=>Promise<void>){const result=tokenWrites.then(action);tokenWrites=result.catch(()=>{});return result;}
 function notify(){for(const listener of expiredListeners)listener();}
 async function expire(expected:number){if(expected!==generation)return;advance();notify();await writeToken(()=>config.clearToken());}
 async function request<T>(path:string,method='GET',body?:unknown,key?:string,photo=false,logoutCsrf?:string):Promise<T>{
  const expected=generation;
  const controller=new AbortController();pending.add(controller);
  const timeout=setTimeout(()=>controller.abort(),20000);
  try{
   await tokenWrites;
   const token=await config.getToken();assertCurrent(expected);
   const headers:Record<string,string>={Accept:photo?'image/*':'application/json'};
   if(token)headers.Authorization='Bearer '+token;
   const requestCsrf=logoutCsrf??csrf;
   if(requestCsrf&&method!=='GET')headers['X-CSRF-Token']=requestCsrf;
   if(key)headers['Idempotency-Key']=key;
   const multipart=typeof FormData!=='undefined'&&body instanceof FormData;
   if(body!==undefined&&!multipart)headers['Content-Type']='application/json';
   const response=await fetch(config.base+path,{method,headers,credentials:'include',body:body===undefined?undefined:multipart?body as FormData:JSON.stringify(body),signal:controller.signal});
   assertCurrent(expected);
   if(response.status===401&&path!=='/auth/login'){await expire(expected);throw changed();}
   if(photo){
    if(!response.ok)throw new LiveError('Foto indisponível.',response.status);
    const blob=await response.blob();assertCurrent(expected);
    const result=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new LiveError('Não foi possível ler a foto.'));reader.readAsDataURL(blob);});
    assertCurrent(expected);return result as T;
   }
   let payload:{data:T;error?:{message:string;fields?:FieldError[]}};
   try{payload=await response.json();}catch{assertCurrent(expected);throw new LiveError('Resposta inválida do serviço.',response.status);}
   assertCurrent(expected);
   if(!response.ok||payload.error)throw new LiveError(payload.error?.message??'Não foi possível concluir.',response.status,payload.error?.fields);
   return payload.data;
  }catch(error){
   assertCurrent(expected);
   if(error instanceof LiveError)throw error;
   throw new LiveError('Não foi possível conectar. Confira sua rede e tente novamente.');
  }finally{clearTimeout(timeout);pending.delete(controller);}
 }
 return {
  onSessionExpired(listener:()=>void){expiredListeners.add(listener);return ()=>{expiredListeners.delete(listener);};},
  async session(){const expected=generation;const s=await request<LiveSession>('/auth/session');assertCurrent(expected);csrf=s.csrfToken;return s.profile;},
  async login(body:unknown){
   // Aguarda a revogação anterior para que seu cookie não apague o novo login.
   if(logoutTask)await logoutTask.catch(()=>{});
   const expected=advance();
   const s=await request<LiveSession>('/auth/login','POST',body);assertCurrent(expected);
   if(s.accessToken)await writeToken(async()=>{assertCurrent(expected);await config.saveToken(s.accessToken!);});
   assertCurrent(expected);csrf=s.csrfToken;return s.profile;
  },
  logout(){
   if(logoutTask)return logoutTask;
   const previousCsrf=csrf;advance();notify();
   const task=(async()=>{try{await request('/auth/logout','POST',undefined,undefined,false,previousCsrf);}finally{await writeToken(()=>config.clearToken());}})();
   logoutTask=task;
   void task.finally(()=>{if(logoutTask===task)logoutTask=undefined;}).catch(()=>{});
   return task;
  },
  async operationKey(){return (await request<{key:string}>('/auth/operation-key')).key;},
  async call<T=unknown>(id:string,options:{params?:Record<string,string>;query?:Record<string,unknown>;body?:unknown;key?:string}={}):Promise<T>{
   const route=[...routes,...catalogPhotoRoutes].find(r=>r.id===id);if(!route)throw new LiveError('Operação não disponível.');
   let path=route.path;for(const [name,value]of Object.entries(options.params??{}))path=path.replace(`{${name}}`,encodeURIComponent(value));
   if(path.includes('{'))throw new LiveError('Selecione um registro antes de continuar.');
   const query=new URLSearchParams();for(const [k,v]of Object.entries(options.query??{}))if(v!==undefined&&v!==null&&v!=='')query.set(k,String(v));
   return request<T>('/core'+path+(query.size?'?'+query:''),route.method,options.body,options.key);
  },
  photo():Promise<string>{return request('/core/usuarios/eu/atleta/foto','GET',undefined,undefined,true);},
  catalogPhoto(kind:'arena'|'court',id:string):Promise<string>{return request(`/core/gestao/${kind==='arena'?'arenas':'quadras'}/${encodeURIComponent(id)}/foto`,'GET',undefined,undefined,true);}
 };
}
