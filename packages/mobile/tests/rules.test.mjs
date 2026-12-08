import test from 'node:test';
import assert from 'node:assert/strict';
import {validateForm} from '../src/features/live/validation.ts';
import {validateForm as webValidate} from '../../web/src/features/live/validation.ts';
import {allPages} from '../../web/src/features/live/pagination.ts';
import {api} from '../../web/src/features/live/api.ts';
import {booking} from '../../web/src/features/integration/domain.ts';
import {operationOptions} from '../src/features/live/operationOptions.ts';

for(const [channel,validate] of [['mobile',validateForm],['web',webValidate]]){
 test(`${channel}: valida horários reais, exclusividade de preços e modalidades`,()=>{
  assert.ok(validate('HorarioRequest',{diaDaSemana:1,horaInicio:'25:00',horaFim:'26:00'}).length);
  assert.equal(validate('HorarioRequest',{diaDaSemana:1,horaInicio:'08:00',horaFim:'22:00'}).length,0);
  const court={nome:'Quadra',esporteIds:[1],precoHora:120,unidadeCobranca:'POR_HORA'};
  assert.equal(validate('QuadraRequest',court).length,0);
  assert.ok(validate('QuadraRequest',{...court,esporteId:1}).length);
  assert.ok(validate('QuadraRequest',{...court,precoSessao:30}).length);
 });
 test(`${channel}: senha, nome e telefone seguem os limites do backend`,()=>{
  assert.ok(validate('CadastroAtletaRequest',{email:'atleta@example.test',senha:'12345678',nomeCompleto:'Atleta',cpf:'12345678901',dataNascimento:'1990-01-01'}).some(e=>e.campo==='senha'));
  assert.equal(validate('AtualizarProprietarioRequest',{razaoSocial:'A'.repeat(150),nomeFantasia:'A'.repeat(150),telefone:'1'.repeat(20),versao:0}).length,0);
  assert.equal(validate('AtualizarProprietarioRequest',{razaoSocial:'A'.repeat(151),nomeFantasia:'A'.repeat(151),telefone:'1'.repeat(21),versao:0}).length,3);
 });
}
test('paginação percorre até a página vazia e identifica página repetida',async t=>{t.mock.method(api,'call',async(_id,{query})=>query.pagina<2?[{id:String(query.pagina)}]:[]);assert.deepEqual(await allPages('minhas'),[{id:'0'},{id:'1'}]);api.call=async()=>[{id:'mesmo'}];await assert.rejects(allPages('minhas'),/páginas/);});
test('todos os estados finais permanecem distintos de pagamento pendente',()=>{for(const status of ['CONCLUIDA','EXPIRADA','AUSENCIA','REJEITADA'])assert.notEqual(booking({id:'r',status}).status,'pending');});
test('ações respeitam corpo, consulta e versão de cada operação',()=>{
 assert.equal(operationOptions('consultar_3',{}, {id:'r'}).body,undefined);
 assert.equal(operationOptions('aprovarProprietario',{}, {id:'p'}).body,undefined);
 assert.deepEqual(operationOptions('desativarAtleta',{versao:4},undefined,true).query,{versao:4});
 assert.deepEqual(operationOptions('definirHorarios',[{diaDaSemana:1,horaInicio:'08:00',horaFim:'18:00'}],{id:'q'}).body,[{diaDaSemana:1,horaInicio:'08:00',horaFim:'18:00'}]);
});
