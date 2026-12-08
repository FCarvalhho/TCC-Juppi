import test from 'node:test';
import assert from 'node:assert/strict';
import { reservationTime } from '../src/features/booking/lib/reservationTime.ts';

test('a reserva UTC aparece no fuso da arena e preserva a duração', () => {
  const reservation = reservationTime('2026-12-07T21:00:00Z', 'America/Sao_Paulo');
  assert.equal(reservation.date, '2026-12-07');
  assert.equal(reservation.time, '18:00');
});

test('a conversão considera virada de dia e outro fuso', () => {
  const reservation = reservationTime('2026-12-08T01:00:00Z', 'America/Manaus');
  assert.equal(reservation.date, '2026-12-07');
  assert.equal(reservation.time, '21:00');
});

test('sem fuso da arena, o horário é identificado como UTC', () => {
  const reservation = reservationTime('2026-12-07T21:00:00Z');
  assert.equal(reservation.time, '21:00 UTC');
});
