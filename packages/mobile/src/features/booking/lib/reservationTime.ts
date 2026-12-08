import { arenaSelection } from './arenaSelection';

export function reservationTime(start: string, timeZone?: string) {
  const local = arenaSelection(start, timeZone ?? 'UTC');
  return {
    date: local?.date ?? start.slice(0, 10),
    time: (local?.time ?? start.slice(11, 16)) + (timeZone ? '' : ' UTC'),
  };
}
