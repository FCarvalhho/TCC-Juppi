import type { Booking } from '../../booking/types/booking';

export function formatMoney(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}
export function filterBookings(items: Booking[], { query = '', status = 'all', date = '', venueId = '' }: { query?: string; status?: 'all' | Booking['status']; date?: string; venueId?: string }): Booking[] {
  const search = query.trim().toLocaleLowerCase('pt-BR');
  return items.filter((booking) => (!date || booking.date === date) && (!venueId || booking.venueId === venueId)
    && (status === 'all' || booking.status === status)
    && `${booking.contactName} ${booking.venueName}`.toLocaleLowerCase('pt-BR').includes(search))
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
}
