import test from 'node:test';
import assert from 'node:assert/strict';
import { detailEntries } from '../src/features/live/view.ts';

test('modalidade exibe disponibilidade legível sem chave interna do ícone', () => {
  const entries = detailEntries({ id: 1, nome: 'Basquete', icone: 'basketball', abrangencia: 'GLOBAL' });
  assert.deepEqual(entries, [['Nome', 'Basquete'], ['Disponibilidade', 'Todas as arenas']]);
});

test('quadra não repete o mesmo preço por hora', () => {
  const entries = detailEntries({ nome: 'Quadra A', precoHora: 80, precoUnitario: 80, unidadeCobranca: 'POR_HORA' });
  assert.equal(entries.filter(([name]) => name.includes('Preço')).length, 1);
  assert.ok(entries.some(([name, value]) => name === 'Preço por hora (R$)' && value === '80'));
  assert.ok(entries.some(([name, value]) => name === 'Cobrança' && value === 'Por hora'));
});
