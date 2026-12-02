import { randomUUID } from 'node:crypto';
import type { AdminDashboard, AuthAccount, Booking, BookingContact, BookingDraft, CreateDraftInput, Dashboard, LoginCredentials, PaymentMethod, Venue, VenueUpdate } from '../types/api.ts';
import type { JuppiGateway } from './juppiGateway.ts';
import { assert } from '../lib/errors.ts';

type StoredVenue = { data: Venue; ownerId: string };
type StoredBooking = { data: Booking; accountId: string };
type StoredDraft = { data: BookingDraft; accountId: string; expiresAt: number };
const accounts: AuthAccount[] = [
  { id: 'athlete-demo', email: 'atleta@juppi.demo', name: 'Atleta de teste', role: 'athlete' },
  { id: 'owner-demo', email: 'anfitriao@juppi.demo', name: 'Anfitrião de teste', role: 'owner', arenaName: 'Arena Jardins' },
  { id: 'admin-demo', email: 'admin@juppi.demo', name: 'Administrador Juppi', role: 'admin' },
  { id: 'owner-other', email: 'outro-gestor@juppi.demo', name: 'Outro gestor', role: 'owner', arenaName: 'Complexo Ibirapuera' },
];
const clone = <T>(value: T): T => structuredClone(value);
export const localDate = (now: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(now);
const localHour = (now: Date) => Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hourCycle: 'h23' }).format(now));

export class MockJuppiGateway implements JuppiGateway {
  private now: () => Date;
  private storedVenues = new Map<string, StoredVenue>();
  private storedBookings = new Map<string, StoredBooking>();
  private storedDrafts = new Map<string, StoredDraft>();
  private confirmations = new Map<string, string>();
  private favoriteIds = new Map<string, Set<string>>();

  constructor(now: () => Date = () => new Date()) {
    this.now = now;
    const seeds: (Venue & { ownerId: string })[] = [
      { id: 'arena-jardins', ownerId: 'owner-demo', name: 'Arena Jardins', neighborhood: 'Jardins', city: 'São Paulo', latitude: -23.565, longitude: -46.664, categories: ['futebol'], pricePerHour: 120, rating: 4.8, reviewCount: 86, availableToday: true, photos: ['/media/football.jpg', '/media/football-day.jpg'], amenities: ['Vestiário', 'Iluminação', 'Estacionamento'], status: 'active' },
      { id: 'praia-urbana', ownerId: 'owner-demo', name: 'Praia Urbana', neighborhood: 'Pinheiros', city: 'São Paulo', latitude: -23.567, longitude: -46.692, categories: ['beach-tennis', 'volei'], pricePerHour: 90, rating: 4.7, reviewCount: 64, availableToday: true, photos: ['/media/beach-tennis.jpg', '/media/volleyball.jpg'], amenities: ['Areia', 'Chuveiro', 'Iluminação'], status: 'active' },
      { id: 'quadra-vila', ownerId: 'owner-demo', name: 'Quadra da Vila', neighborhood: 'Setor Santos Dumont', city: 'Goiânia', latitude: -16.64765, longitude: -49.33762, categories: ['volei'], pricePerHour: 75, rating: 4.6, reviewCount: 32, availableToday: false, photos: ['/media/volleyball.jpg'], amenities: ['Vestiário', 'Arquibancada'], status: 'active' },
      { id: 'complexo-ibirapuera', ownerId: 'owner-other', name: 'Complexo Ibirapuera', neighborhood: 'Moema', city: 'São Paulo', latitude: -23.603, longitude: -46.665, categories: ['futebol', 'volei'], pricePerHour: 150, rating: 4.9, reviewCount: 118, availableToday: true, photos: ['/media/football-day.jpg'], amenities: ['Vestiário', 'Estacionamento', 'Lanchonete'], status: 'active' },
    ];
    for (const { ownerId, ...data } of seeds) this.storedVenues.set(data.id, { data, ownerId });
    const day = localDate(this.now());
    const next = new Date(`${day}T12:00:00Z`); next.setUTCDate(next.getUTCDate() + 1);
    const tomorrow = next.toISOString().slice(0, 10);
    const seedBookings = [
      ['arena-jardins', day, '08:00', 'Lucas Martins', 'confirmed'],
      ['praia-urbana', day, '17:00', 'Marina Costa', 'confirmed'],
      ['arena-jardins', day, '19:00', 'Rafael Souza', 'confirmed'],
      ['quadra-vila', day, '20:00', 'Ana Oliveira', 'cancelled'],
      ['arena-jardins', tomorrow, '18:00', 'Lucas Martins', 'confirmed'],
      ['complexo-ibirapuera', tomorrow, '18:00', 'Pedro Lima', 'confirmed'],
    ] as const;
    seedBookings.forEach(([venueId, date, time, contactName, status], index) => {
      const venue = this.venue(venueId);
      const booking: Booking = { id: `booking-seed-${index + 1}`, venueId, venueName: venue.name, neighborhood: venue.neighborhood, sport: venue.categories[0], date, time, durationHours: 1, pricePerHour: venue.pricePerHour, total: venue.pricePerHour, contactName, contactEmail: 'atleta@juppi.demo', status, paymentMethod: 'pix' };
      this.storedBookings.set(booking.id, { data: booking, accountId: 'athlete-demo' });
    });
  }

  authenticate({ email, password }: LoginCredentials): AuthAccount | null {
    const account = accounts.find((entry) => entry.email === email.trim().toLowerCase());
    return account && password === 'Juppi123' ? clone(account) : null;
  }
  venues(): Venue[] {
    return clone([...this.storedVenues.values()].filter(({ data }) => data.status === 'active').map(({ data }) => data));
  }
  venue(id: string): Venue {
    const venue = this.storedVenues.get(id);
    assert(venue, 404, 'VENUE_NOT_FOUND', 'Espaço não encontrado.');
    return clone(venue.data);
  }
  ownerVenues(account: AuthAccount): Venue[] {
    assert(account.role === 'owner', 403, 'FORBIDDEN', 'Esta área é exclusiva do gestor.');
    return clone([...this.storedVenues.values()].filter((venue) => venue.ownerId === account.id).map(({ data }) => data));
  }
  updateVenue(account: AuthAccount, id: string, input: VenueUpdate): Venue {
    const venue = this.storedVenues.get(id);
    assert(venue, 404, 'VENUE_NOT_FOUND', 'Espaço não encontrado.');
    assert(account.role === 'owner' && venue.ownerId === account.id, 403, 'FORBIDDEN', 'Você só pode editar seus próprios espaços.');
    venue.data = { ...venue.data, ...input };
    return clone(venue.data);
  }
  private releaseExpired() {
    const timestamp = this.now().getTime();
    for (const [id, draft] of this.storedDrafts) if (draft.expiresAt <= timestamp) this.storedDrafts.delete(id);
  }
  private isFree(venueId: string, date: string, hour: number, duration: number, exceptDraft?: string): boolean {
    const overlaps = (booking: BookingDraft) => booking.venueId === venueId && booking.date === date && hour < Number(booking.time.slice(0, 2)) + booking.durationHours && Number(booking.time.slice(0, 2)) < hour + duration;
    return ![...this.storedBookings.values()].some(({ data }) => data.status === 'confirmed' && overlaps(data))
      && ![...this.storedDrafts.entries()].some(([id, { data }]) => id !== exceptDraft && overlaps(data));
  }
  slots(venueId: string, date: string, durationHours: number): string[] {
    this.releaseExpired();
    const venue = this.venue(venueId);
    const today = localDate(this.now());
    if (venue.status !== 'active' || date < today || (date === today && !venue.availableToday)) return [];
    return Array.from({ length: 15 }, (_, index) => index + 7)
      .filter((hour) => hour + durationHours <= 22 && (date !== today || hour > localHour(this.now())) && this.isFree(venueId, date, hour, durationHours))
      .map((hour) => `${String(hour).padStart(2, '0')}:00`);
  }
  createDraft(account: AuthAccount, input: CreateDraftInput): BookingDraft {
    assert(account.role === 'athlete', 403, 'FORBIDDEN', 'A reserva pelo aplicativo é exclusiva da conta de atleta.');
    const venue = this.venue(input.venueId);
    assert(venue.categories.includes(input.sport), 400, 'INVALID_SPORT', 'A modalidade não está disponível neste espaço.');
    assert(this.slots(input.venueId, input.date, input.durationHours).includes(input.time), 409, 'SLOT_UNAVAILABLE', 'Este horário não está disponível. Escolha outro.');
    const data: BookingDraft = { ...input, id: `draft-${randomUUID()}`, venueName: venue.name, neighborhood: venue.neighborhood, pricePerHour: venue.pricePerHour, total: Math.round(venue.pricePerHour * 100) * input.durationHours / 100 };
    this.storedDrafts.set(data.id, { data, accountId: account.id, expiresAt: this.now().getTime() + 15 * 60 * 1000 });
    return clone(data);
  }
  getDraft(account: AuthAccount, id: string): BookingDraft {
    this.releaseExpired();
    const draft = this.storedDrafts.get(id);
    assert(draft && draft.accountId === account.id, 404, 'DRAFT_NOT_FOUND', 'Sua seleção expirou ou não foi encontrada. Escolha um horário novamente.');
    return clone(draft.data);
  }
  setContact(account: AuthAccount, id: string, contact: BookingContact): BookingDraft {
    const data = { ...this.getDraft(account, id), contactName: contact.name, contactEmail: contact.email };
    this.storedDrafts.get(id)!.data = data;
    return clone(data);
  }
  confirm(account: AuthAccount, id: string, paymentMethod: PaymentMethod): Booking {
    const existingId = this.confirmations.get(id);
    if (existingId) return this.booking(account, existingId);
    const draft = this.getDraft(account, id);
    assert(draft.contactName && draft.contactEmail, 400, 'CONTACT_REQUIRED', 'Informe seus dados de contato.');
    const venue = this.venue(draft.venueId);
    assert(venue.status === 'active' && this.isFree(draft.venueId, draft.date, Number(draft.time.slice(0, 2)), draft.durationHours, id), 409, 'SLOT_UNAVAILABLE', 'O espaço ou horário não está mais disponível.');
    const data: Booking = { ...draft, id: `booking-${randomUUID()}`, status: 'confirmed', paymentMethod, contactName: draft.contactName, contactEmail: draft.contactEmail };
    this.storedBookings.set(data.id, { data, accountId: account.id });
    this.confirmations.set(id, data.id);
    this.storedDrafts.delete(id);
    return clone(data);
  }
  private canRead(account: AuthAccount, stored: StoredBooking): boolean {
    return account.role === 'admin' || (account.role === 'athlete' && stored.accountId === account.id) || (account.role === 'owner' && this.storedVenues.get(stored.data.venueId)?.ownerId === account.id);
  }
  bookings(account: AuthAccount): Booking[] {
    return clone([...this.storedBookings.values()].filter((stored) => this.canRead(account, stored)).map(({ data }) => data).sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`)));
  }
  booking(account: AuthAccount, id: string): Booking {
    const stored = this.storedBookings.get(id);
    assert(stored && this.canRead(account, stored), 404, 'BOOKING_NOT_FOUND', 'Reserva não encontrada.');
    return clone(stored.data);
  }
  cancel(account: AuthAccount, id: string): Booking {
    const data = this.booking(account, id);
    this.storedBookings.get(id)!.data = { ...data, status: 'cancelled' };
    return this.booking(account, id);
  }
  review(account: AuthAccount, id: string, rating: number, comment: string): Booking {
    const data = this.booking(account, id);
    assert(account.role === 'athlete' && data.status === 'confirmed', 403, 'FORBIDDEN', 'Somente o atleta da reserva pode avaliá-la.');
    const now = this.now();
    const completed = data.date < localDate(now) || (data.date === localDate(now) && Number(data.time.slice(0, 2)) + data.durationHours <= localHour(now));
    assert(completed, 409, 'BOOKING_NOT_COMPLETED', 'A avaliação fica disponível após o horário da partida.');
    assert(!data.review, 409, 'ALREADY_REVIEWED', 'Esta reserva já foi avaliada.');
    this.storedBookings.get(id)!.data = { ...data, review: { rating, comment } };
    const venue = this.storedVenues.get(data.venueId)!.data;
    venue.rating = Math.round((venue.rating * venue.reviewCount + rating) / (venue.reviewCount + 1) * 10) / 10;
    venue.reviewCount++;
    return this.booking(account, id);
  }
  favorites(account: AuthAccount): string[] { return [...(this.favoriteIds.get(account.id) ?? [])]; }
  toggleFavorite(account: AuthAccount, venueId: string): string[] {
    this.venue(venueId);
    const ids = this.favoriteIds.get(account.id) ?? new Set<string>();
    if (ids.has(venueId)) ids.delete(venueId); else ids.add(venueId);
    this.favoriteIds.set(account.id, ids);
    return this.favorites(account);
  }
  dashboard(account: AuthAccount, date: string): Dashboard {
    const venues = this.ownerVenues(account);
    const bookings = this.bookings(account).filter((booking) => booking.date === date).sort((a, b) => a.time.localeCompare(b.time));
    const confirmed = bookings.filter((booking) => booking.status === 'confirmed');
    return { date, account: clone(account), venues, bookings, metrics: { confirmed: confirmed.length, cancelled: bookings.length - confirmed.length, reservedHours: confirmed.reduce((sum, booking) => sum + booking.durationHours, 0), bookedValue: confirmed.reduce((sum, booking) => sum + booking.total, 0) } };
  }
  adminDashboard(account: AuthAccount): AdminDashboard {
    assert(account.role === 'admin', 403, 'FORBIDDEN', 'Esta área é exclusiva da administração Juppi.');
    const venues = clone([...this.storedVenues.values()].map(({ data }) => data));
    return { date: localDate(this.now()), venues, accounts: clone(accounts), metrics: { venues: venues.length, activeVenues: venues.filter((venue) => venue.status === 'active').length, accounts: accounts.length, confirmedBookings: [...this.storedBookings.values()].filter(({ data }) => data.status === 'confirmed').length } };
  }
  setVenueStatus(account: AuthAccount, id: string, status: Venue['status']): Venue {
    assert(account.role === 'admin', 403, 'FORBIDDEN', 'Esta área é exclusiva da administração Juppi.');
    const data = this.venue(id);
    this.storedVenues.get(id)!.data = { ...data, status };
    return this.venue(id);
  }
}
