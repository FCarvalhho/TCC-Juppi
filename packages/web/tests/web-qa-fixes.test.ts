import test from 'node:test';
import assert from 'node:assert/strict';
import { detailEntries } from '../src/features/live/view.ts';
import { adminApprovalActions } from '../src/features/live/adminApprovalActions.ts';

test('detalhes da quadra exibem o preço uma vez e traduzem a cobrança', () => {
  const entries = detailEntries({ nome: 'Quadra A', precoHora: 80, precoUnitario: 80, unidadeCobranca: 'POR_HORA' });
  assert.equal(entries.filter(([name]) => name.includes('Preço')).length, 1);
  assert.ok(entries.some(([name, value]) => name === 'Preço por hora (R$)' && value === '80'));
  assert.ok(entries.some(([name, value]) => name === 'Cobrança' && value === 'Por hora'));
});

test('modalidade não expõe chave interna e mostra a disponibilidade', () => {
  assert.deepEqual(detailEntries({ nome: 'Basquete', icone: 'basketball', abrangencia: 'GLOBAL' }), [
    ['Nome', 'Basquete'], ['Disponibilidade', 'Todas as arenas'],
  ]);
});

test('administração não oferece aprovação repetida e mantém a ação de revisão', () => {
  const params = { id: 'arena-1' };
  assert.deepEqual(adminApprovalActions('adminOwners', { situacao: 'APROVADA' }, params).map(action => action.id), ['rejeitarProprietario']);
  assert.deepEqual(adminApprovalActions('adminArenas', { situacao: 'PUBLICADA' }, params).map(action => action.id), ['rejeitarArena']);
  assert.deepEqual(adminApprovalActions('adminArenas', { situacao: 'REJEITADA' }, params).map(action => action.id), ['aprovarArena']);
  assert.deepEqual(adminApprovalActions('adminOwners', { situacao: 'PENDENTE' }, params).map(action => action.id), ['aprovarProprietario', 'rejeitarProprietario']);
});
