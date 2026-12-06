import test from 'node:test';
import assert from 'node:assert/strict';
import { schemas } from '../src/features/live/contracts.ts';
import { initialValues,normalizeForm } from '../src/features/live/form.ts';
import { validateForm } from '../src/features/live/validation.ts';
import { createLiveClient,LiveError } from '../src/features/live/client.ts';

test('formulários enviam apenas os campos do DTO e preservam a versão do perfil',()=>{
 const raw={usuarioId:'u',nomeCompleto:'Atleta',cpf:'12345678901',versao:8,criadoEm:'2026-01-01'};
 assert.deepEqual(normalizeForm(schemas.AtualizarAtletaRequest,initialValues(schemas.AtualizarAtletaRequest,raw)),{nomeCompleto:'Atleta',versao:8});
 const court=normalizeForm(schemas.QuadraRequest,{nome:'Quadra',esporteIds:[1],unidadeCobranca:'POR_HORA',precoHora:'120,50',precoSessao:90,duracaoSessaoMinutos:50});
 assert.equal((court as Record<string,unknown>).duracaoSessaoMinutos,undefined);assert.equal((court as Record<string,unknown>).precoHora,120.5);assert.equal(validateForm('QuadraRequest',court).length,0);
});
test('sessão web fica em cookie e erros do backend mantêm status e campos',async t=>{
 const calls:RequestInit[]=[];let n=0;
 t.mock.method(globalThis,'fetch',async(_url:unknown,init:RequestInit)=>{calls.push(init);n++;return new Response(JSON.stringify(n===1?{data:{profile:{email:'teste@juppi.test'},csrfToken:'csrf'}}:{error:{message:'Versão antiga.',fields:[{campo:'versao',mensagem:'Atualize o cadastro.'}]}}),{status:n===1?200:409,headers:{'Content-Type':'application/json'}});});
 const api=createLiveClient({base:'/api/v1/web',getToken:async()=>null,saveToken:async()=>{throw Error('Não persistir token web');},clearToken:async()=>{}});
 await api.login({email:'teste@juppi.test',senha:'SenhaDeTeste123!'});
 await assert.rejects(api.call('atualizarAtleta',{body:{nomeCompleto:'Teste',versao:0}}),e=>e instanceof LiveError&&e.status===409&&e.fields[0].campo==='versao');
 assert.equal(calls[1].credentials,'include');assert.equal((calls[1].headers as Record<string,string>)['X-CSRF-Token'],'csrf');assert.equal((calls[1].headers as Record<string,string>).Authorization,undefined);
 assert.deepEqual(JSON.parse(String(calls[0].body)),{email:'teste@juppi.test',senha:'SenhaDeTeste123!'});
});
