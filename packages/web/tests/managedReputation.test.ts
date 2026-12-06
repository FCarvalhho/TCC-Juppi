import test from 'node:test';
import assert from 'node:assert/strict';
import {managedReputation} from '../src/features/management/managedReputation.ts';
test('quadra fora do catálogo público não consulta reputação',async()=>{let calls=0;const rep=await managedReputation(false,async()=>{calls++;throw Error('404');});assert.equal(calls,0);assert.equal(rep.reputationUnavailable,true);});
test('falha de reputação não elimina espaços publicados da listagem',async()=>{const rows=await Promise.all([managedReputation(true,async()=>{throw Object.assign(Error('404'),{status:404});}),managedReputation(true,async()=>({media:4.5,quantidadeAvaliacoes:2}))]);assert.equal(rows[0].reputationUnavailable,true);assert.equal(rows[1].rating,4.5);assert.equal(rows.length,2);});
test('sem avaliações é diferente de reputação indisponível',async()=>{assert.deepEqual(await managedReputation(true,async()=>({media:0,quantidadeAvaliacoes:0})),{rating:0,reviewCount:0,reputationUnavailable:false});});
test('sessão expirada não é mascarada como reputação indisponível',async()=>{await assert.rejects(managedReputation(true,async()=>{throw Object.assign(Error('Expirada'),{status:401});}),/Expirada/);});
