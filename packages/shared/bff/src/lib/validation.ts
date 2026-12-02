import type { BookingContact, CreateDraftInput, PaymentMethod, SportCategory, VenueUpdate } from '../types/api.ts';
import { assert } from './errors.ts';

export function object(input: unknown): Record<string, unknown> {
  assert(input !== null && typeof input === 'object' && !Array.isArray(input), 400, 'INVALID_INPUT', 'Envie um objeto JSON válido.');
  return input as Record<string, unknown>;
}
export function text(value: unknown, name: string, max = 120): string {
  assert(typeof value === 'string' && value.trim().length > 0 && value.length <= max, 400, 'INVALID_INPUT', `Informe ${name} válido.`);
  return value.trim();
}
export function email(value: unknown): string {
  const normalized = text(value, 'um e-mail', 254).toLowerCase();
  assert(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized), 400, 'INVALID_INPUT', 'Informe um e-mail válido.');
  return normalized;
}
export function password(value: unknown): string {
  assert(typeof value === 'string' && value.length > 0 && value.length <= 256, 400, 'INVALID_INPUT', 'Informe uma senha válida.');
  return value;
}
export function date(value: unknown): string {
  assert(typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value), 400, 'INVALID_DATE', 'Informe uma data no formato AAAA-MM-DD.');
  const parsed = new Date(`${value}T12:00:00Z`);
  assert(Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value, 400, 'INVALID_DATE', 'Informe uma data existente.');
  return value;
}
export function duration(value: unknown): number {
  const parsed = typeof value === 'string' && value !== '' ? Number(value) : value;
  assert(typeof parsed === 'number' && Number.isInteger(parsed) && parsed >= 1 && parsed <= 4, 400, 'INVALID_DURATION', 'A duração deve ser de 1 a 4 horas inteiras.');
  return parsed;
}
export function draft(input: unknown): CreateDraftInput {
  const body = object(input);
  assert(['futebol', 'beach-tennis', 'volei'].includes(String(body.sport)), 400, 'INVALID_INPUT', 'Selecione uma modalidade válida.');
  const time = text(body.time, 'um horário');
  assert(/^(0[7-9]|1\d|2[01]):00$/.test(time), 400, 'INVALID_INPUT', 'Selecione um horário de funcionamento.');
  return { venueId: text(body.venueId, 'o espaço'), sport: body.sport as SportCategory, date: date(body.date), time, durationHours: duration(body.durationHours) };
}
export function contact(input: unknown): BookingContact {
  const body = object(input);
  return { name: text(body.name, 'o nome'), email: email(body.email) };
}
export function payment(input: unknown): PaymentMethod {
  const body = object(input);
  assert(body.paymentMethod === 'pix' || body.paymentMethod === 'card', 400, 'INVALID_INPUT', 'Escolha PIX ou cartão para a simulação.');
  return body.paymentMethod;
}
export function venueUpdate(input: unknown): VenueUpdate {
  const body = object(input);
  assert(typeof body.pricePerHour === 'number' && Number.isFinite(body.pricePerHour) && body.pricePerHour > 0 && body.pricePerHour <= 10000, 400, 'INVALID_INPUT', 'Informe um preço por hora entre R$ 0,01 e R$ 10.000.');
  return { name: text(body.name, 'o nome do espaço'), pricePerHour: Math.round(body.pricePerHour * 100) / 100 };
}
