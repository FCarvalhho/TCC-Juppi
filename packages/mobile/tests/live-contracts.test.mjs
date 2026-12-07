import test from 'node:test';
import assert from 'node:assert/strict';
import { schemas } from '../src/features/live/contracts.ts';
import { normalizeForm,initialValues } from '../src/features/live/form.ts';
import { validateForm } from '../src/features/live/validation.ts';
import { createLiveClient } from '../src/features/live/client.ts';

test('mobile preserva versão e envia CPF, nascimento e senha no contrato real',()=>{
 const data=normalizeForm(schemas.CadastroAtletaRequest,{email:' TESTE@JUPPI.TEST ',senha:'SenhaDeTeste123!',nomeCompleto:'Atleta',cpf:'12345678901',dataNascimento:'2000-01-01'});
 assert.equal(data.email,'teste@juppi.test');assert.equal(validateForm('CadastroAtletaRequest',data).length,0);
 assert.deepEqual(initialValues(schemas.AtualizarAtletaRequest,{usuarioId:'u',nomeCompleto:'Atleta',versao:7,cpf:'12345678901'}),{nomeCompleto:'Atleta',versao:7});
 assert.ok(validateForm('CadastroAtletaRequest',{...data,dataNascimento:'2020-01-01'}).some(e=>e.campo==='dataNascimento'));
});
test('modalidade aceita nome de 2 a 50 caracteres e descrição de até 150',()=>{
 assert.deepEqual(validateForm('ModalidadeRequest',{nome:'Futsal',descricao:'Quadra coberta'}),[]);
 assert.ok(validateForm('ModalidadeRequest',{nome:'F'}).some(error=>error.campo==='nome'));
 assert.ok(validateForm('ModalidadeRequest',{nome:'Futsal',descricao:'x'.repeat(151)}).some(error=>error.campo==='descricao'));
});
test('cliente mobile persiste somente a sessão do BFF e limpa no logout',async t=>{
 let stored=null;const requests=[];
 t.mock.method(globalThis,'fetch',async(url,options)=>{requests.push({url,options});return new Response(JSON.stringify({data:url.endsWith('/login')?{profile:{papeis:['ATLETA']},accessToken:'bff-session'}:null}),{status:200,headers:{'Content-Type':'application/json'}});});
 const api=createLiveClient({base:'http://localhost/api/v1/mobile',getToken:async()=>stored,saveToken:async token=>{stored=token;},clearToken:async()=>{stored=null;}});
 await api.login({email:'teste@juppi.test',senha:'SenhaDeTeste123!'});assert.equal(stored,'bff-session');await api.logout();assert.equal(requests[1].options.headers.Authorization,'Bearer bff-session');assert.equal(stored,null);
});
