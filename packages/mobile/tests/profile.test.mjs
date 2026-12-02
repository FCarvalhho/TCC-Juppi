import test from 'node:test';
import assert from 'node:assert/strict';
import { createProfileService,validatePhoto } from '../../web/src/features/profile/profileService.ts';

const athlete={kind:'athlete',name:' Nome Atualizado ',email:'teste@juppi.test',document:'90000000201',birthDate:'1998-05-20',tradeName:'',phone:'',version:7,hasPhoto:false};
test('edição de atleta envia apenas nome e versão, sem alterar documento ou login',async()=>{
  let request;
  const service=createProfileService({call:async(id,options)=>{request={id,...options};return {versao:8};}});
  const result=await service.save(athlete);
  assert.deepEqual(request,{id:'atualizarAtleta',body:{nomeCompleto:'Nome Atualizado',versao:7}});
  assert.equal(result.version,8);
});
test('edição do proprietário permite limpar os campos opcionais e preserva versão',async()=>{
  let body;
  const service=createProfileService({call:async(_id,options)=>{body=options.body;return {versao:2};}});
  await service.save({...athlete,kind:'owner',name:'Empresa Teste',version:1});
  assert.deepEqual(body,{razaoSocial:'Empresa Teste',nomeFantasia:'',telefone:'',versao:1});
});
test('conflito de edição não é repetido nem sobrescreve uma versão mais recente',async()=>{
  let calls=0;const error=new Error('Perfil alterado em outra sessão.');
  const service=createProfileService({call:async()=>{calls++;throw error;}});
  await assert.rejects(service.save(athlete),error);assert.equal(calls,1);
});
test('foto exige JPG/PNG não vazio e até 2 MB',()=>{
  assert.doesNotThrow(()=>validatePhoto('image/png',2*1024*1024));
  assert.throws(()=>validatePhoto('image/gif',100));assert.throws(()=>validatePhoto('image/jpeg',0));assert.throws(()=>validatePhoto('image/png',2*1024*1024+1));
});
test('upload e remoção usam o campo foto e a versão atual como query',async()=>{
  const calls=[];const service=createProfileService({call:async(id,options)=>{calls.push({id,...options});return {versao:11};}});
  const form=new FormData();form.append('foto',new Blob(['png'],{type:'image/png'}),'foto.png');
  await service.upload(form,10);await service.removePhoto(11);
  assert.equal(calls[0].id,'foto_1');assert.equal(calls[0].body.get('foto').name,'foto.png');assert.deepEqual(calls[0].query,{versao:10});assert.deepEqual(calls[1],{id:'removerFoto',query:{versao:11}});
});


