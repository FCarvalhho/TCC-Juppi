import test from 'node:test';
import assert from 'node:assert/strict';
import {availableStarts} from '../src/features/booking/lib/availableStarts.ts';
const slot=(start,end)=>({inicio:`2026-12-10T${start}:00-03:00`,fim:`2026-12-10T${end}:00-03:00`});
test('remarcação não atravessa intervalo ocupado e preserva o fuso do início',()=>{
 const rows=[slot('08:00','09:00'),slot('09:00','10:00'),slot('11:00','12:00')];
 assert.deepEqual(availableStarts(rows,120),[rows[0]]);
 assert.equal(availableStarts(rows,120)[0].inicio,'2026-12-10T08:00:00-03:00');
});
test('remarcação usa a duração original também em intervalos por sessão',()=>{
 const rows=[{...slot('08:00','08:30'),unidadeCobranca:'POR_SESSAO'},{...slot('08:30','09:00'),unidadeCobranca:'POR_SESSAO'}];
 assert.deepEqual(availableStarts(rows,60),[rows[0]]);
 assert.deepEqual(availableStarts(rows,90),[]);
 assert.deepEqual(availableStarts(rows,0),[]);
});
