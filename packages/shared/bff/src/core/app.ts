import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { createServer, type IncomingMessage } from 'node:http';
import type { Config } from '../config.ts';
import { ApiError, assert } from '../lib/errors.ts';
import { readJson } from '../http/json.ts';
import { routes, type Route, type PerfilResponse, type AcessoResponse } from './contracts.ts';
import { catalogPhotoRoutes } from '../../../catalogPhotos.ts';
import { validateForm, validateValue, type FieldError } from './validation.ts';
import { withSportIcons } from './sportIcons.ts';

type Session = {token:string; csrf:string; upstream:string; expires:number; channel:string; profile:PerfilResponse};
class CoreError extends ApiError { fields:FieldError[]; constructor(status:number,code:string,message:string,fields:FieldError[]=[]){super(status,code,message);this.fields=fields;} }
const uuid=/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i;
export function createCoreApp(config:Config){
 const sessions=new Map<string,Session>();
 const attempts=new Map<string,{count:number;until:number}>();
 const call=async(path:string,init:RequestInit={})=>{
  try{return await fetch(`${config.backendUrl}/api/v1${path}`,{...init,redirect:'error',signal:AbortSignal.timeout(15000)});}
  catch(error){throw new CoreError(error instanceof Error&&error.name==='TimeoutError'?504:502,'BACKEND_UNAVAILABLE','Não foi possível acessar o serviço. Tente novamente.');}
 };
 const decode=async(res:Response):Promise<unknown>=>{
  if(res.status===204)return null;
  let data:unknown;try{data=await res.json();}catch{throw new CoreError(502,'INVALID_RESPONSE','O serviço retornou uma resposta inválida.');}
  if(!res.ok){const d=data as {codigo?:string;erro?:string;mensagem?:string;campos?:FieldError[]};throw new CoreError(res.status,d.codigo??'BACKEND_ERROR',d.erro??d.mensagem??'Não foi possível concluir a operação.',Array.isArray(d.campos)?d.campos:[]);}
  return data;
 };
 const token=(req:IncomingMessage,channel:string)=>channel==='web'?req.headers.cookie?.split(';').map(x=>x.trim()).find(x=>x.startsWith('juppi_session='))?.slice(14):req.headers.authorization?.match(/^Bearer ([A-Za-z0-9_-]+)$/)?.[1];
 const cookie=(value:string,age:number)=>`juppi_session=${value}; Path=/api/v1/web; HttpOnly; SameSite=Lax; Max-Age=${age}${config.secureCookies?'; Secure':''}`;
 return createServer({requestTimeout:20000,headersTimeout:10000,maxHeaderSize:16384},async(req,res)=>{
  const meta={requestId:randomUUID(),mode:'live'};
  res.setHeader('X-Request-Id',meta.requestId);res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Vary','Origin');
  const send=(data:unknown,status=200)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify({data,meta}));};
  let session:Session|undefined;
  try{
   for(const [k,v]of sessions)if(v.expires<=Date.now())sessions.delete(k);
   for(const [k,v]of attempts)if(v.until<=Date.now())attempts.delete(k);
   const origin=req.headers.origin;
   if(origin){assert(config.webOrigins.includes(origin),403,'ORIGIN_NOT_ALLOWED','Origem não autorizada.');res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Access-Control-Allow-Credentials','true');}
   const url=new URL(req.url??'/','http://localhost');
   if(url.pathname==='/health'&&req.method==='GET'){const upstream=await call('/saude');await decode(upstream);send({service:'juppi-bff',status:'ok',core:'connected'});return;}
   const match=/^\/api\/v1\/(web|mobile)(\/.*)$/.exec(url.pathname);assert(match,404,'NOT_FOUND','Rota não encontrada.');
   const [,channel,path]=match;
   if(req.method==='OPTIONS'){assert(origin,403,'ORIGIN_REQUIRED','Origem obrigatória.');res.writeHead(204,{'Access-Control-Allow-Methods':'GET, POST, PUT, PATCH, DELETE, OPTIONS','Access-Control-Allow-Headers':'Content-Type, Authorization, X-CSRF-Token, Idempotency-Key','Access-Control-Max-Age':'600'});res.end();return;}
   const mutation=req.method!=='GET';
   if(channel==='web'&&mutation)assert(origin&&config.webOrigins.includes(origin),403,'ORIGIN_REQUIRED','Origem da aplicação obrigatória.');
   const credential=token(req,channel);session=credential?sessions.get(credential):undefined;
   if(session?.channel!==channel)session=undefined;
   const requireSession=()=>{assert(session,401,'UNAUTHENTICATED','Sua sessão expirou. Entre novamente.');if(channel==='web'&&mutation){const c=req.headers['x-csrf-token'];assert(typeof c==='string'&&Buffer.byteLength(c)===Buffer.byteLength(session.csrf)&&timingSafeEqual(Buffer.from(c),Buffer.from(session.csrf)),403,'INVALID_CSRF','Atualize a sessão antes de continuar.');}return session;};
   const sessionData=(s:Session)=>({profile:s.profile,csrfToken:channel==='web'?s.csrf:undefined,accessToken:channel==='mobile'?s.token:undefined,expiresAt:new Date(s.expires).toISOString()});
   if(path==='/auth/login'){
    assert(req.method==='POST',405,'METHOD_NOT_ALLOWED','Use POST.');
    const ip=req.socket.remoteAddress??'unknown';const a=attempts.get(ip)??{count:0,until:Date.now()+60000};assert(a.count<20,429,'TOO_MANY_ATTEMPTS','Muitas tentativas. Aguarde um minuto.');a.count++;attempts.set(ip,a);
    const body=await readJson(req);const errors=validateForm('LoginRequest',body);if(errors.length)throw new CoreError(400,'ENTRADA_INVALIDA','Confira os campos informados.',errors);
    const login=await decode(await call('/autenticacao/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})) as AcessoResponse;
    assert(login.token&&login.expiraEm,502,'INVALID_RESPONSE','Sessão inválida recebida do serviço.');
    const profile=await decode(await call('/usuarios/eu',{headers:{Authorization:`Bearer ${login.token}`}})) as PerfilResponse;
    assert(sessions.size<1000,503,'SESSION_LIMIT','Tente novamente mais tarde.');
    if(session){await call('/autenticacao/logout',{method:'POST',headers:{Authorization:`Bearer ${session.upstream}`}});sessions.delete(session.token);}
    session={token:randomBytes(32).toString('base64url'),csrf:randomBytes(32).toString('base64url'),upstream:login.token,expires:Math.min(Date.parse(login.expiraEm),Date.now()+config.sessionTtlMs),channel,profile};
    sessions.set(session.token,session);if(channel==='web')res.setHeader('Set-Cookie',cookie(session.token,Math.floor((session.expires-Date.now())/1000)));send(sessionData(session));return;
   }
   if(path==='/auth/session'){
    assert(req.method==='GET',405,'METHOD_NOT_ALLOWED','Use GET.');const s=requireSession();s.profile=await decode(await call('/usuarios/eu',{headers:{Authorization:`Bearer ${s.upstream}`}})) as PerfilResponse;send(sessionData(s));return;
   }
   if(path==='/auth/operation-key'){ assert(req.method==='GET',405,'METHOD_NOT_ALLOWED','Use GET.'); requireSession(); send({key:randomUUID()});return; }
   if(path==='/auth/logout'){
    assert(req.method==='POST',405,'METHOD_NOT_ALLOWED','Use POST.');const s=requireSession();
    try{await decode(await call('/autenticacao/logout',{method:'POST',headers:{Authorization:`Bearer ${s.upstream}`}}));}finally{sessions.delete(s.token);if(channel==='web')res.setHeader('Set-Cookie',cookie('',0));}send(null);return;
   }
   assert(path.startsWith('/core/'),404,'NOT_FOUND','Rota não encontrada.');const corePath=path.slice(5);
   assert(!/%|\\|\.\./.test(corePath),400,'INVALID_PATH','Caminho inválido.');
   const route=([...routes,...catalogPhotoRoutes] as Route[]).sort((a,b)=>(a.path.match(/\{/g)?.length??0)-(b.path.match(/\{/g)?.length??0)).find(r=>r.method===req.method&&new RegExp('^'+r.path.replace(/\{[^}]+\}/g,'[a-zA-Z0-9_-]+')+'$').test(corePath));
   assert(route&&corePath!=='/webhooks/asaas'&&!corePath.startsWith('/autenticacao/login')&&!corePath.startsWith('/autenticacao/logout'),404,'NOT_FOUND','Rota não disponível neste canal.');
   if(!route.public)requireSession();
   if(route.public&&mutation){const key=`public:${req.socket.remoteAddress}`;const a=attempts.get(key)??{count:0,until:Date.now()+60000};assert(a.count<30,429,'TOO_MANY_ATTEMPTS','Aguarde antes de tentar novamente.');a.count++;attempts.set(key,a);}
   const headers:Record<string,string>={Accept:req.method==='GET'&&corePath.endsWith('/foto')?'image/*':'application/json'};if(session)headers.Authorization=`Bearer ${session.upstream}`;
   for(const p of route.parameters){
    if(p.in==='header'&&p.name.toLowerCase()==='idempotency-key'){const key=req.headers['idempotency-key'];assert(typeof key==='string'&&uuid.test(key),400,'INVALID_IDEMPOTENCY_KEY','Informe uma chave de idempotência UUID válida.');headers['Idempotency-Key']=key;}
    if(p.in==='query'){const v=url.searchParams.get(p.name);if(p.required)assert(v!==null,400,'ENTRADA_INVALIDA',`Informe ${p.name}.`);if(v!==null){const e=validateValue(p.schema,['number','integer'].includes(p.schema.type??'')?Number(v):v,p.name);if(e.length)throw new CoreError(400,'ENTRADA_INVALIDA','Confira os filtros.',e);}}
   }
   const query=new URLSearchParams();for(const p of route.parameters)if(p.in==='query')for(const value of url.searchParams.getAll(p.name))query.append(p.name,value);
   let body:BodyInit|undefined;
   if(route.multipart){
    const contentType=req.headers['content-type'];assert(contentType?.startsWith('multipart/form-data;'),415,'UNSUPPORTED_MEDIA_TYPE','Envie uma foto como multipart/form-data.');
    const chunks:Buffer[]=[];let size=0;for await(const chunk of req){size+=(chunk as Buffer).length;assert(size<=3*1024*1024,413,'PAYLOAD_TOO_LARGE','A foto deve ter até 2 MB.');chunks.push(chunk as Buffer);}body=new Uint8Array(Buffer.concat(chunks));headers['Content-Type']=contentType!;
   }else if(route.body){const data=await readJson(req);const name=route.body.$ref?.split('/').at(-1)??(route.body.type==='array'?'Horarios':'');const errors=name?validateForm(name,data):validateValue(route.body,data);if(errors.length)throw new CoreError(400,'ENTRADA_INVALIDA','Confira os campos informados.',errors);body=JSON.stringify(data);headers['Content-Type']='application/json';}
   const upstream=await call(corePath+(query.size?'?'+query:''),{method:req.method,headers,body});
   if(req.method==='GET'&&corePath.endsWith('/foto')&&upstream.ok){const bytes=await upstream.arrayBuffer();res.writeHead(200,{'Content-Type':upstream.headers.get('content-type')??'application/octet-stream'});res.end(Buffer.from(bytes));return;}
   const result=await decode(upstream);
   if(req.method==='DELETE'&&/^\/usuarios\/eu\/(atleta|proprietario)$/.test(corePath)&&session){sessions.delete(session.token);if(channel==='web')res.setHeader('Set-Cookie',cookie('',0));}
   send(req.method==='GET'?withSportIcons(corePath,result):result,upstream.status===204?200:upstream.status);
  }catch(error){
   const e=error instanceof ApiError?error:new CoreError(500,'INTERNAL_ERROR','Não foi possível concluir a solicitação.');
   if(e.status===401&&session){sessions.delete(session.token);if(session.channel==='web')res.setHeader('Set-Cookie',cookie('',0));}
   if(!res.headersSent)res.writeHead(e.status,{'Content-Type':'application/json; charset=utf-8'});
   res.end(JSON.stringify({error:{code:e.code,message:e.message,fields:e instanceof CoreError?e.fields:[]},meta}));
  }
 });
}
