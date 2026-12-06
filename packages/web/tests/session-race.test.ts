import test from 'node:test';
import assert from 'node:assert/strict';
import {createLiveClient} from '../src/features/live/client.ts';

test('requisição anterior ao logout deve ser descartada', async () => {
  const original = globalThis.fetch;
  let release;
  const client = createLiveClient({base:'http://qa',getToken:async()=>null,saveToken:async()=>{},clearToken:async()=>{}});
  globalThis.fetch = async url => url.endsWith('/auth/logout') ? Response.json({data:null}) : new Promise(resolve=>{release=()=>resolve(Response.json({data:{perfil:'anterior'}}));});
  try {
    const pending=client.call('esportes');
    await new Promise(resolve=>setImmediate(resolve));
    await client.logout();
    release();
    await assert.rejects(pending, /sessão mudou/);
  } finally {globalThis.fetch=original;}
});

test('resposta em leitura deve ser descartada se ocorrer novo login', async () => {
  const original=globalThis.fetch;
  let release;
  const client=createLiveClient({base:'http://qa',getToken:async()=>null,saveToken:async()=>{},clearToken:async()=>{}});
  globalThis.fetch=async url=>url.endsWith('/auth/login')?Response.json({data:{profile:{usuarioId:'novo'}}}):{status:200,ok:true,json:()=>new Promise(resolve=>{release=()=>resolve({data:{perfil:'anterior'}});})};
  try {
    const pending=client.call('esportes');
    await new Promise(resolve=>setImmediate(resolve));
    await client.login({});
    release();
    await assert.rejects(pending, /sessão mudou/);
  } finally {globalThis.fetch=original;}
});

test('logout cancela consulta imediatamente e mantém credenciais para revogação',async()=>{
 const old=globalThis.fetch;let signal;let release;let logoutHeaders;let notifications=0;let cleared=0;
 const client=createLiveClient({base:'http://qa',getToken:async()=>'token-anterior',saveToken:async()=>{},clearToken:async()=>{cleared++;}});
 client.onSessionExpired(()=>notifications++);
 globalThis.fetch=async(url,init)=>{if(url.endsWith('/auth/logout')){logoutHeaders=init.headers;return new Promise(resolve=>{release=()=>resolve(Response.json({data:null}));});}signal=init.signal;return new Promise((resolve,reject)=>init.signal.addEventListener('abort',()=>reject(Error('abort'))));};
 try{const pending=client.call('esportes');const rejected=assert.rejects(pending,/sessão mudou/);await new Promise(r=>setImmediate(r));const logout=client.logout();assert.equal(signal.aborted,true);assert.equal(notifications,1);await new Promise(r=>setImmediate(r));assert.equal(logoutHeaders.Authorization,'Bearer token-anterior');release();await logout;await rejected;assert.equal(cleared,1);}finally{globalThis.fetch=old;}
});
test('novo login aguarda logout e sua credencial não é apagada pela limpeza anterior',async()=>{
 const old=globalThis.fetch;let release;let stored='antigo';const order=[];
 const client=createLiveClient({base:'http://qa',getToken:async()=>stored,saveToken:async token=>{stored=token;order.push('save');},clearToken:async()=>{stored=null;order.push('clear');}});
 globalThis.fetch=async url=>{if(url.endsWith('/auth/logout'))return new Promise(resolve=>{release=()=>resolve(Response.json({data:null}));});order.push('login');return Response.json({data:{profile:{usuarioId:'novo'},accessToken:'novo'}});};
 try{const logout=client.logout();const login=client.login({});await new Promise(r=>setImmediate(r));assert.deepEqual(order,[]);release();await logout;await login;assert.equal(stored,'novo');assert.deepEqual(order,['clear','login','save']);}finally{globalThis.fetch=old;}
});
test('logout limpa credencial local mesmo quando o serviço falha',async()=>{
 const old=globalThis.fetch;let cleared=0;const client=createLiveClient({base:'http://qa',getToken:async()=>null,saveToken:async()=>{},clearToken:async()=>{cleared++;}});
 globalThis.fetch=async()=>{throw Error('offline');};try{await assert.rejects(client.logout(),/Não foi possível conectar/);assert.equal(cleared,1);}finally{globalThis.fetch=old;}
});
