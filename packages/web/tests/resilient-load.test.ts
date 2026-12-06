import test from 'node:test';
import assert from 'node:assert/strict';
import {optionalData,nextPageAvailable} from '../src/features/live/resilientLoad.ts';
test('falha secundária preserva dados principais sem inventar valores',async()=>{const rows=await Promise.all([{id:'1'},{id:'2'}].map(async row=>({...row,receipt:await optionalData(async()=>{if(row.id==='1')throw Error('rede');return {valor:80};},{aviso:'Indisponível'})})));assert.equal(rows.length,2);assert.equal(rows[0].receipt.aviso,'Indisponível');assert.equal(rows[1].receipt.valor,80);});
test('sessão expirada nunca vira informação opcional indisponível',async()=>{const error=Object.assign(Error('expired'),{status:401});await assert.rejects(optionalData(async()=>{throw error;},{}),e=>e===error);await assert.rejects(nextPageAvailable(async()=>{throw error;}),e=>e===error);});
test('próxima página só fica disponível quando realmente contém registros',async()=>{assert.equal(await nextPageAvailable(async()=>[]),false);assert.equal(await nextPageAvailable(async()=>[{id:1}]),true);assert.equal(await nextPageAvailable(async()=>{throw Error('rede');}),null);assert.equal(await nextPageAvailable(async()=>({erro:true})),null);});
