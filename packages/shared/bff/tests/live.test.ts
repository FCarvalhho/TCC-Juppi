import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { createApp,closeApp } from '../src/app.ts';
import { readConfig } from '../src/config.ts';
import { validateForm } from '../src/core/validation.ts';
import { routes,schemas,type Schema } from '../src/core/contracts.ts';

test('Expo Web em 8083 pode iniciar login e consultar sessão pelo BFF', async t => {
 const server=createApp({config:readConfig({BACKEND_URL:'http://127.0.0.1:8081'})});
 server.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>closeApp(server));
 const base=`http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1/web`;
 const origin='http://localhost:8083';
 const preflight=await fetch(`${base}/auth/login`,{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type'}});
 assert.equal(preflight.status,204);
 assert.equal(preflight.headers.get('access-control-allow-origin'),origin);
 assert.match(preflight.headers.get('access-control-allow-methods')??'',/POST/);
 const session=await fetch(`${base}/auth/session`,{headers:{Origin:origin}});
 assert.equal(session.status,401);
 assert.equal(session.headers.get('access-control-allow-origin'),origin);
 const blocked=await fetch(`${base}/auth/session`,{headers:{Origin:'http://localhost:8084'}});
 assert.equal(blocked.status,403);
 assert.equal(blocked.headers.get('access-control-allow-origin'),null);
});

test('fotos de arena e quadra passam pelo BFF como multipart e imagem binária', async t => {
 const id='00000000-0000-4000-8000-000000000001';
 const bytes=Buffer.from([137,80,78,71,13,10,26,10]);
 const received:{path:string;method:string;type?:string;accept?:string;auth?:string;size:number}[]=[];
 const upstream=createServer(async(req,res)=>{
  const chunks:Buffer[]=[];for await(const chunk of req)chunks.push(chunk as Buffer);
  received.push({path:req.url!,method:req.method!,type:req.headers['content-type'],accept:req.headers.accept,auth:req.headers.authorization,size:Buffer.concat(chunks).length});
  if(req.url==='/api/v1/autenticacao/login'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({token:'owner-core-token',expiraEm:new Date(Date.now()+600000).toISOString()}));return;}
  if(req.url==='/api/v1/usuarios/eu'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({usuarioId:id,email:'owner@test.local',papeis:['PROPRIETARIO']}));return;}
  if(req.method==='GET'&&req.url?.endsWith('/foto')){res.setHeader('Content-Type','image/png');res.end(bytes);return;}
  if(req.method==='DELETE'){res.statusCode=204;res.end();return;}
  res.setHeader('Content-Type','application/json');res.end(JSON.stringify({fotoUrl:`/api/v1/catalogo/quadras/${id}/foto?versao=1`,versaoFoto:1}));
 });upstream.listen(0,'127.0.0.1');await once(upstream,'listening');t.after(()=>new Promise<void>(resolve=>upstream.close(()=>resolve())));
 const server=createApp({config:readConfig({BACKEND_URL:`http://127.0.0.1:${(upstream.address() as AddressInfo).port}`})});server.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>closeApp(server));
 const base=`http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1`;
 const publicImage=await fetch(`${base}/mobile/core/catalogo/quadras/${id}/foto`);assert.equal(publicImage.status,200);assert.equal(publicImage.headers.get('content-type'),'image/png');assert.deepEqual(Buffer.from(await publicImage.arrayBuffer()),bytes);assert.equal(received.at(-1)?.accept,'image/*');
 const login=await fetch(`${base}/web/auth/login`,{method:'POST',headers:{Origin:'http://localhost:5173','Content-Type':'application/json'},body:JSON.stringify({email:'owner@test.local',senha:'SenhaDeTeste123!'})});const session=await login.json();
 const headers={Origin:'http://localhost:5173',Cookie:login.headers.get('set-cookie')!.split(';')[0],'X-CSRF-Token':session.data.csrfToken};
 const form=new FormData();form.append('foto',new Blob([bytes],{type:'image/png'}),'foto.png');
 const upload=await fetch(`${base}/web/core/gestao/quadras/${id}/foto`,{method:'PUT',headers,body:form});assert.equal(upload.status,200);assert.equal((await upload.json()).data.versaoFoto,1);
 assert.match(received.at(-1)?.type??'',/^multipart\/form-data; boundary=/);assert.equal(received.at(-1)?.auth,'Bearer owner-core-token');assert.ok((received.at(-1)?.size??0)>bytes.length);
 const privateImage=await fetch(`${base}/web/core/gestao/arenas/${id}/foto`,{headers});assert.equal(privateImage.status,200);assert.deepEqual(Buffer.from(await privateImage.arrayBuffer()),bytes);
 const removed=await fetch(`${base}/web/core/gestao/arenas/${id}/foto`,{method:'DELETE',headers});assert.equal(removed.status,200);
});

test('validação acompanha maioridade, senha, documento, moeda e horários do Java',()=>{
 assert.ok(validateForm('CadastroAtletaRequest',{email:'a@b.test',senha:'curta',nomeCompleto:'Teste',cpf:'123',dataNascimento:'2015-01-01'}).length>=3);
 assert.equal(validateForm('CadastroAtletaRequest',{email:'a@b.test',senha:'SenhaDeTeste123!',nomeCompleto:'Teste',cpf:'12345678901',dataNascimento:'2000-01-01'}).length,0);
 assert.ok(validateForm('CadastroProprietarioRequest',{email:'a@b.test',senha:'SenhaDeTeste123!',razaoSocial:'Teste',tipoDocumento:'CNPJ',numeroDocumento:'12345678901'}).some(e=>e.campo==='numeroDocumento'));
 assert.ok(validateForm('QuadraRequest',{nome:'Quadra',esporteIds:[1,1],unidadeCobranca:'POR_HORA',precoHora:1.123}).length>=2);
 assert.ok(validateForm('Horarios',[{diaDaSemana:1,horaInicio:'08:00',horaFim:'12:00'},{diaDaSemana:1,horaInicio:'11:00',horaFim:'14:00'}]).length);
});
test('adaptador real preserva contrato, protege CSRF e não entrega token Java',async t=>{
 const calls:{url:string;method:string;auth?:string;body:string}[]=[];
 const upstream=createServer(async(req,res)=>{let body='';for await(const chunk of req)body+=chunk;calls.push({url:req.url!,method:req.method!,auth:req.headers.authorization,body});res.setHeader('Content-Type','application/json');
  if(req.url==='/api/v1/autenticacao/login'){res.end(JSON.stringify({token:'secret-backend-token',expiraEm:new Date(Date.now()+600000).toISOString()}));return;}
  if(req.url==='/api/v1/usuarios/eu'){res.end(JSON.stringify({usuarioId:'u',email:'owner@test.local',papeis:['PROPRIETARIO']}));return;}
  if(req.url==='/api/v1/usuarios/eu/proprietario'&&req.method==='PUT'){res.statusCode=409;res.end(JSON.stringify({codigo:'CONFLITO',mensagem:'Perfil alterado em outra sessão.',campos:[]}));return;}
  res.end(JSON.stringify([]));
 });upstream.listen(0,'127.0.0.1');await once(upstream,'listening');t.after(()=>new Promise<void>(resolve=>upstream.close(()=>resolve())));
 const server=createApp({config:readConfig({BACKEND_URL:`http://127.0.0.1:${(upstream.address() as AddressInfo).port}`})});server.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>closeApp(server));
 const base=`http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1/web`;const origin='http://localhost:5173';
 const login=await fetch(base+'/auth/login',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({email:'owner@test.local',senha:'SenhaDeTeste123!'})});
 const session=await login.json();assert.equal(login.status,200);assert.equal(session.data.accessToken,undefined);assert.ok(!JSON.stringify(session).includes('secret-backend-token'));assert.match(login.headers.get('set-cookie')!,/HttpOnly/);
 const cookie=login.headers.get('set-cookie')!.split(';')[0];const headers={Origin:origin,Cookie:cookie,'Content-Type':'application/json'};
 const blocked=await fetch(base+'/core/usuarios/eu/proprietario',{method:'PUT',headers,body:JSON.stringify({razaoSocial:'Titular',versao:0})});assert.equal(blocked.status,403);
 const edited=await fetch(base+'/core/usuarios/eu/proprietario',{method:'PUT',headers:{...headers,'X-CSRF-Token':session.data.csrfToken},body:JSON.stringify({razaoSocial:'Titular',versao:0})});assert.equal(edited.status,409);assert.equal((await edited.json()).error.code,'CONFLITO');assert.equal(calls.at(-1)?.auth,'Bearer secret-backend-token');
 const unknown=await fetch(base+'/core/actuator/env',{headers});assert.equal(unknown.status,404);assert.ok(!calls.some(c=>c.url.includes('actuator')));
 const isolated=await fetch(base.replace('/web','/mobile')+'/auth/session',{headers});assert.equal(isolated.status,401);
});

test('todas as operações de domínio encaminham método, rota, corpo e parâmetros',async t=>{
 const received:{path:string;method:string}[]=[];
 const upstream=createServer(async(req,res)=>{for await(const chunk of req)void chunk;received.push({path:req.url!,method:req.method!});res.setHeader('Content-Type','application/json');res.end(JSON.stringify(req.url==='/api/v1/autenticacao/login'?{token:'core-token',expiraEm:new Date(Date.now()+600000).toISOString()}:req.url==='/api/v1/usuarios/eu'?{usuarioId:'u',papeis:['ATLETA','PROPRIETARIO','ADMINISTRADOR']}:[]));});upstream.listen(0,'127.0.0.1');await once(upstream,'listening');t.after(()=>new Promise<void>(resolve=>upstream.close(()=>resolve())));
 const server=createApp({config:readConfig({BACKEND_URL:`http://127.0.0.1:${(upstream.address() as AddressInfo).port}`})});server.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>closeApp(server));const base=`http://127.0.0.1:${(server.address() as AddressInfo).port}/api/v1/mobile`;
 async function login(){const r=await fetch(base+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:'test@juppi.test',senha:'SenhaDeTeste123!'})});return (await r.json()).data.accessToken as string;}
 let token=await login();const id='00000000-0000-4000-8000-000000000001';
 function sample(schema:Schema,key=''):unknown{const s=schema.$ref?schemas[schema.$ref.split('/').at(-1)!]:schema;if(s.enum)return s.enum[0];if(s.type==='object')return Object.fromEntries((s.required??[]).map(k=>[k,sample(s.properties![k],k)]));if(s.type==='array')return Array.from({length:s.minItems??0},()=>sample(s.items??{}));if(s.type==='number'||s.type==='integer')return Math.max(s.minimum??1,1);if(s.type==='boolean')return true;if(s.format==='uuid')return id;if(s.format==='email')return 'test@juppi.test';if(s.format==='date')return '2000-01-01';if(s.format==='date-time')return '2030-01-01T12:00:00Z';if(key==='senha')return 'SenhaDeTeste123!';if(key==='cpf'||key==='numeroDocumento')return '12345678901';if(key==='estado')return 'SP';return 'Teste';}
 const exposed=routes.filter(r=>!['login','logout','receber'].includes(r.id));
 for(const path of ['/administracao/modalidades','/gestao/arenas/{arena}/modalidades','/catalogo/modalidades','/catalogo/busca'])assert.ok(exposed.some(route=>route.path===path),`Rota ausente: ${path}`);
 for(const route of exposed){
  if(route.id==='desativarAtleta'||route.id==='desativarProprietario')token=await login();
  const path=route.path.replace(/\{[^}]+\}/g,id);const query=new URLSearchParams();const headers:Record<string,string>={Authorization:`Bearer ${token}`};
  for(const p of route.parameters){if(p.in==='query')query.set(p.name,String(sample(p.schema,p.name)));if(p.in==='header'&&p.name==='Idempotency-Key')headers[p.name]=id;}
  let body:BodyInit|undefined;
  if(route.multipart){const form=new FormData();form.append('foto',new Blob(['teste'],{type:'image/png'}),'teste.png');body=form;}
  else if(route.body){let value=sample(route.body);if(route.body.$ref?.endsWith('/QuadraRequest'))value={nome:'Quadra',esporteIds:[1],precoHora:100,unidadeCobranca:'POR_HORA'};headers['Content-Type']='application/json';body=JSON.stringify(value);}
  const response=await fetch(base+'/core'+path+(query.size?'?'+query:''),{method:route.method,headers,body});const result=await response.text();assert.equal(response.status,200,route.id+': '+result);
  assert.equal(received.at(-1)?.method,route.method);assert.equal(received.at(-1)?.path,'/api/v1'+path+(query.size?'?'+query:''));
  if(route.id==='desativarAtleta'||route.id==='desativarProprietario')token=await login();
 }
});
