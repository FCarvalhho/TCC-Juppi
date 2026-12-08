import test from 'node:test';
import assert from 'node:assert/strict';
import { maskCnpj, maskDocument, maskPhone } from '../src/lib/registrationMasks.ts';

test('máscaras exibem CPF e CNPJ sem alterar seus dígitos', () => {
  assert.equal(maskDocument('12345678901'), '123.456.789-01');
  assert.equal(maskCnpj('12345678000199'), '12.345.678/0001-99');
  assert.equal(maskDocument('12345678000199'), '12.345.678/0001-99');
});

test('telefone diferencia oito e nove dígitos após o DDD', () => {
  assert.equal(maskPhone('1133334444'), '(11) 3333-4444');
  assert.equal(maskPhone('11933334444'), '(11) 93333-4444');
});
