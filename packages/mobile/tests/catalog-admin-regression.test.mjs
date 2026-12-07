import test from 'node:test';
import assert from 'node:assert/strict';
import {publicCourts} from '../src/features/catalog/services/publicCourts.ts';
import {groupCourtModalities} from '../src/features/catalog/services/groupCourtModalities.ts';

import {arenaSelection} from '../src/features/booking/lib/arenaSelection.ts';
import {adminService} from '../../web/src/features/admin/adminService.ts';
import {api} from '../../web/src/features/live/api.ts';

test('catálogo não repete quadra com o mesmo identificador em arenas ou páginas sobrepostas',async()=>{
 const result=await publicCourts({call:async()=>[{id:'quadra-1'},{id:'quadra-2'}]},async()=>[{id:'arena-1'},{id:'arena-1'}]);
 assert.deepEqual(result.rows.map(row=>row.court.id),['quadra-1','quadra-2']);
});

test('busca textual consulta só as arenas retornadas pelo backend',async()=>{
 const consulted=[];
 const result=await publicCourts({call:async(_route,{params})=>{consulted.push(params.id);return [{id:'quadra-local',modalidades:[{id:42,nome:'Futebol de sabão'}]}];}},async()=>{throw Error('A listagem completa não deve ser chamada.');},[{id:'arena-encontrada'}]);
 assert.deepEqual(consulted,['arena-encontrada']);
 assert.equal(result.rows[0].court.modalidades[0].nome,'Futebol de sabão');
});

test('quadra com mais de uma modalidade aparece uma vez e mantém todos os esportes',async()=>{
 const result=await publicCourts({call:async()=>[
  {id:'quadra-1',esporteId:1,esporte:'Futebol'},
  {id:'quadra-1',esporteId:2,esporte:'Vôlei'},
  {id:'quadra-1',esporteId:2,esporte:'Vôlei'},
 ]},async()=>[{id:'arena-1'}]);
 assert.equal(result.rows.length,1);
 assert.deepEqual(result.rows[0].court.modalidades,[{id:1,nome:'Futebol'},{id:2,nome:'Vôlei'}]);
});

test('páginas sobrepostas e modalidades múltiplas mantêm chaves únicas no catálogo',async()=>{
 const calls=[];
 const result=await publicCourts({call:async(_route,{params})=>{
  calls.push(params.id);
  return params.id==='arena-1'
   ? [{id:'quadra-1',esporteId:1,esporte:'Futebol'},{id:'quadra-1',esporteId:2,esporte:'Vôlei'}]
   : [{id:'quadra-2',esporteId:3,esporte:'Tênis'}];
 }},async()=>[{id:'arena-1'},{id:'arena-2'},{id:'arena-1'}]);
 assert.deepEqual(calls,['arena-1','arena-2']);
 assert.deepEqual(result.rows.map(({court})=>court.id),['quadra-1','quadra-2']);
 assert.equal(new Set(result.rows.map(({court})=>court.id)).size,result.rows.length);
 assert.deepEqual(result.rows[0].court.modalidades.map(({nome})=>nome),['Futebol','Vôlei']);
});

test('detalhe da arena agrupa modalidades repetidas sem criar cartões duplicados',()=>{
 const courts=groupCourtModalities([{id:'quadra-1',esporteId:1,esporte:'Futebol'},{id:'quadra-1',esporteId:2,esporte:'Vôlei'}]);
 assert.equal(courts.length,1);
 assert.deepEqual(courts[0].modalidades.map(({id})=>id),[1,2]);
});

test('catálogo preserva quadras das arenas disponíveis e sinaliza falha parcial',async()=>{
 const result=await publicCourts({call:async(_,options)=>{if(options.params.id==='falha')throw Error('offline');return [{id:'quadra'}];}},async()=>[{id:'ok'},{id:'falha'}]);
 assert.equal(result.failed,1);assert.equal(result.rows.length,1);assert.equal(result.rows[0].court.id,'quadra');
});
test('catálogo não confunde falha total com catálogo vazio',async()=>{
 await assert.rejects(publicCourts({call:async()=>{throw Error('offline');}},async()=>[{id:'a'}]),/consultar as quadras/);
 assert.deepEqual(await publicCourts({call:async()=>[]},async()=>[]),{rows:[],failed:0});
});
test('nova consulta recupera arena que falhou sem duplicar quadras',async()=>{
 let offline=true;const api={call:async(_,options)=>{if(offline&&options.params.id==='b')throw Error('offline');return [{id:options.params.id}];}};
 const pages=async()=>[{id:'a'},{id:'b'}];
 assert.equal((await publicCourts(api,pages)).failed,1);offline=false;
 const recovered=await publicCourts(api,pages);assert.equal(recovered.failed,0);assert.deepEqual(recovered.rows.map(r=>r.court.id),['a','b']);
});
test('data e horário de busca usam juntos o fuso da arena na virada do dia',()=>{
 assert.deepEqual(arenaSelection('2026-12-03T01:00:00Z','America/Sao_Paulo'),{date:'2026-12-02',time:'22:00'});
 assert.deepEqual(arenaSelection('2026-12-03T01:00:00Z','UTC'),{date:'2026-12-03',time:'01:00'});
 assert.deepEqual(arenaSelection('2026-12-03T03:00:00Z','America/Sao_Paulo'),{date:'2026-12-03',time:'00:00'});
 assert.equal(arenaSelection('data inválida'),null);
});
for(const failed of ['arenas_2','proprietarios'])test('admin mantém a outra seção quando falha '+failed,async()=>{
 const original=api.call;
 api.call=async(id,options)=>{if(id===failed)throw Error('offline');if(options?.query?.pagina)return [];return id==='arenas_2'?[{id:'a',situacao:'PUBLICADA'}]:[{id:'p',razaoSocial:'Gestor'}];};
 try{const result=await adminService.dashboard();assert.equal(result.unavailable.arenas,failed==='arenas_2');assert.equal(result.unavailable.owners,failed==='proprietarios');if(failed==='arenas_2'){assert.equal(result.metrics.venues,null);assert.equal(result.accounts.length,1);}else{assert.equal(result.metrics.accounts,null);assert.equal(result.venues.length,1);}}
 finally{api.call=original;}
});
test('admin informa erro quando ambas as consultas falham e volta a carregar após recuperação',async()=>{
 const original=api.call;try{api.call=async()=>{throw Error('offline');};await assert.rejects(adminService.dashboard(),/carregar o painel/);api.call=async()=>[];const recovered=await adminService.dashboard();assert.deepEqual(recovered.unavailable,{arenas:false,owners:false});assert.equal(recovered.metrics.venues,0);}finally{api.call=original;}
});
