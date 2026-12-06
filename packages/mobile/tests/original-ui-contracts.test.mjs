import test from 'node:test';
import assert from 'node:assert/strict';
import { booking, metrics, updateCourt, slots, selectedStart } from '../../web/src/features/integration/domain.ts';

test('interface original mantém pendências distintas de confirmação e cancelamento', () => {
  const base={id:'r',inicio:'2030-01-01T12:00:00-03:00',fim:'2030-01-01T13:00:00-03:00',precoTotal:120};
  const rows=['PAGAMENTO_PENDENTE','CONFIRMADA','CANCELADA_PELO_ATLETA','CONCLUIDA'].map(status=>booking({...base,status}));
  assert.deepEqual(rows.map(r=>r.status),['pending','confirmed','cancelled','completed']);
  assert.equal(rows[3].statusLabel,'CONCLUIDA');
  assert.deepEqual(metrics(rows),{confirmed:1,cancelled:1,reservedHours:1,bookedValue:120});
});

test('edição pela interface original preserva modalidades e cobrança por sessão',async t=>{
  const transport=globalThis.fetch;t.after(()=>{globalThis.fetch=transport;});let sent;
  globalThis.fetch=async (_url,options)=>{
    if(options.method==='PUT'){sent=JSON.parse(options.body);return Response.json({data:{}});}
    return Response.json({data:{id:'q',nome:'Quadra A',modalidades:[{id:1},{id:2}],descricao:'Descrição',coberta:true,iluminada:false,unidadeCobranca:'POR_SESSAO',precoUnitario:100,duracaoSessaoMinutos:90}});
  };
  await updateCourt('q','Quadra editada',150);
  assert.equal(sent.nome,'Quadra editada');assert.deepEqual(sent.esporteIds,[1,2]);assert.equal(sent.precoSessao,150);assert.equal(sent.duracaoSessaoMinutos,90);assert.equal(sent.precoHora,undefined);assert.equal(sent.coberta,true);
});

test('seleção mantém fuso do backend e não oferece duração que cruza intervalo ocupado',async t=>{
  const transport=globalThis.fetch;t.after(()=>{globalThis.fetch=transport;});
  globalThis.fetch=async(url)=>{if(url.includes('/catalogo/arenas?'))return Response.json({data:url.includes('pagina=0')?[{id:'a'}]:[]});if(url.includes('/arenas/a/quadras'))return Response.json({data:[{id:'q',unidadeCobranca:'POR_HORA'}]});return Response.json({data:[12,13,15].map(hour=>({inicio:`2030-01-01T${hour}:00:00-03:00`,fim:`2030-01-01T${hour+1}:00:00-03:00`,unidadeCobranca:'POR_HORA',duracaoMinutos:60}))});};
  assert.deepEqual(await slots('q','2030-01-01',2),['12:00']);
  assert.equal(await selectedStart('q','2030-01-01',2,'12:00'),'2030-01-01T12:00:00-03:00');
});
