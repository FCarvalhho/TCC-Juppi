import test from 'node:test';
import assert from 'node:assert/strict';
import {registrationPayload} from '../src/features/registration/services/registrationPayload.ts';
import {validateForm as mobileValidate} from '../src/features/live/validation.ts';
import {validateForm as webValidate} from '../../web/src/features/live/validation.ts';
import {api} from '../../web/src/features/live/api.ts';
import {registerAccount} from '../../web/src/features/auth/signupService.ts';
const input={name:' Nome de Teste ',email:' TESTE@EXAMPLE.COM ',password:'SenhaDeTeste123!',document:'123.456.789-01',phone:' 11999999999 ',birthDate:'2000-01-01'};
test('cadastro atleta normaliza dados, preserva senha e não envia dados de gestor ou foto',()=>{
 const body=registrationPayload({...input,role:'athlete'});assert.deepEqual(Object.keys(body).sort(),['cpf','dataNascimento','email','nomeCompleto','senha']);assert.equal(body.cpf,'12345678901');assert.equal(body.email,'teste@example.com');assert.equal(body.senha,input.password);assert.deepEqual(mobileValidate('CadastroAtletaRequest',body),[]);
});
test('cadastro gestor web e mobile enviam o mesmo DTO',async()=>{
 const old=api.call;let captured;api.call=async(id,options)=>{captured={id,body:options.body};};
 try{await registerAccount(input);assert.equal(captured.id,'cadastrarProprietario');assert.deepEqual(captured.body,registrationPayload({...input,role:'owner'}));}finally{api.call=old;}
});
for(const [name,validate] of [['web',webValidate],['mobile',mobileValidate]]){
 test(name+': cadastros recusam senha curta, data inexistente e atleta menor',()=>{
  const body=registrationPayload({...input,role:'athlete'});
  for(const change of [{senha:'12345678'},{dataNascimento:'2020-01-01'},{dataNascimento:'2000-02-30'},{cpf:'123'}])assert.ok(validate('CadastroAtletaRequest',{...body,...change}).length);
 });
 test(name+': gestor aceita CNPJ e recusa documento incompleto',()=>{
  const body=registrationPayload({...input,role:'owner',document:'12.345.678/0001-90'});assert.equal(body.tipoDocumento,'CNPJ');assert.deepEqual(validate('CadastroProprietarioRequest',body),[]);assert.ok(validate('CadastroProprietarioRequest',{...body,numeroDocumento:'123'}).length);
 });
 test(name+': quadra exige modalidade e preços coerentes; horários não podem se sobrepor',()=>{
  assert.deepEqual(validate('QuadraRequest',{nome:'Quadra',esporteIds:[1],unidadeCobranca:'POR_HORA',precoHora:120}),[]);
  assert.ok(validate('QuadraRequest',{nome:'Quadra',esporteIds:[],unidadeCobranca:'POR_HORA',precoHora:120}).length);
  assert.ok(validate('QuadraRequest',{nome:'Quadra',esporteIds:[1],unidadeCobranca:'POR_HORA',precoHora:120,precoSessao:80}).length);
  assert.ok(validate('Horarios',[{diaDaSemana:1,horaInicio:'08:00',horaFim:'12:00'},{diaDaSemana:1,horaInicio:'11:00',horaFim:'13:00'}]).length);
 });
}
test('cadastro web inválido não envia requisição',async()=>{const old=api.call;let calls=0;api.call=async()=>{calls++;};try{await assert.rejects(registerAccount({...input,password:'123'}));assert.equal(calls,0);}finally{api.call=old;}});
