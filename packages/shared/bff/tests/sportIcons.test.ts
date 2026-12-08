import test from 'node:test';
import assert from 'node:assert/strict';
import { sportIcon, withSportIcons } from '../src/core/sportIcons.ts';

test('modalidades recebem ícones estáveis pelo nome, inclusive após novos IDs', () => {
  assert.equal(sportIcon('Airsoft'), 'target');
  assert.equal(sportIcon('Basquete'), 'basketball');
  assert.equal(sportIcon('Beach Tennis'), 'tennis');
  assert.equal(sportIcon('Futevôlei'), 'volleyball');
  assert.equal(sportIcon('Futsal'), 'soccer');
  assert.equal(sportIcon('Kart'), 'kart');
  assert.equal(sportIcon('Paintball'), 'paintball');
  assert.equal(sportIcon('Vôlei de Areia'), 'volleyball');
  assert.equal(sportIcon('Modalidade nova'), 'sports');
  const list=[{id:1,nome:'Kart',abrangencia:'GLOBAL'}];
  assert.deepEqual(withSportIcons('/catalogo/modalidades',list),[{...list[0],icone:'kart'}]);
  assert.deepEqual(withSportIcons('/gestao/arenas/arena-id/modalidades',list),[{...list[0],icone:'kart'}]);
  assert.equal(withSportIcons('/catalogo/arenas',list),list);
});
