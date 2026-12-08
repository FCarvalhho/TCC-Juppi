import test from 'node:test';
import assert from 'node:assert/strict';
import {createLiveClient,LiveError} from '../src/features/live/client.ts';
const create=()=>createLiveClient({base:'http://qa',getToken:async()=>null,saveToken:async()=>{},clearToken:async()=>{}});
test('cliente atual usa cookie, preserva CSRF no logout e não envia Bearer no web',async()=>{
 const old=globalThis.fetch;const calls:RequestInit[]=[];
 globalThis.fetch=async(_url,init)=>{calls.push(init!);return Response.json({data:{profile:{usuarioId:'u'},csrfToken:'csrf'}});};
 try{const client=create();await client.login({});await client.call('esportes');await client.logout();
 assert.equal(calls[0].credentials,'include');
 assert.equal((calls[0].headers as Record<string,string>)['X-CSRF-Token'],undefined);
 assert.equal((calls[1].headers as Record<string,string>)['X-CSRF-Token'],undefined);
 assert.equal((calls[2].headers as Record<string,string>)['X-CSRF-Token'],'csrf');
 assert.equal((calls[2].headers as Record<string,string>).Authorization,undefined);
 }finally{globalThis.fetch=old;}
});
test('cliente atual preserva status, mensagem e campos de erro',async()=>{
 const old=globalThis.fetch;globalThis.fetch=async()=>Response.json({error:{message:'Acesso negado.',fields:[{campo:'nome',mensagem:'Inválido'}]}},{status:403});
 try{await assert.rejects(create().call('esportes'),error=>error instanceof LiveError&&error.status===403&&error.message==='Acesso negado.'&&error.fields.length===1);}finally{globalThis.fetch=old;}
});
test('rede e JSON inválido geram erro sem repetir escrita',async()=>{
 const old=globalThis.fetch;let count=0;
 try{globalThis.fetch=async()=>{count++;throw Error('offline');};await assert.rejects(create().login({}),/Não foi possível conectar/);assert.equal(count,1);
 globalThis.fetch=async()=>new Response('<html>erro</html>',{status:502});await assert.rejects(create().call('esportes'),error=>error instanceof LiveError&&error.status===502&&/Resposta inválida/.test(error.message));
 }finally{globalThis.fetch=old;}
});
