import type { AdminDashboard, AuthAccount, Booking, BookingContact, BookingDraft, CreateDraftInput, Dashboard, LoginCredentials, PaymentMethod, Venue, VenueUpdate } from '../types/api.ts';

// Porta de integração: as telas e os controllers não dependem do armazenamento demo.
// A implementação HTTP para o Core Java depende dos endpoints ainda não existentes.
type Awaitable<T> = T | Promise<T>;
export interface JuppiGateway {
  authenticate(credentials: LoginCredentials): Awaitable<AuthAccount | null>;
  venues(): Awaitable<Venue[]>;
  venue(id: string): Awaitable<Venue>;
  ownerVenues(account: AuthAccount): Awaitable<Venue[]>;
  updateVenue(account: AuthAccount, id: string, input: VenueUpdate): Awaitable<Venue>;
  slots(venueId: string, date: string, durationHours: number): Awaitable<string[]>;
  createDraft(account: AuthAccount, input: CreateDraftInput): Awaitable<BookingDraft>;
  getDraft(account: AuthAccount, id: string): Awaitable<BookingDraft>;
  setContact(account: AuthAccount, id: string, contact: BookingContact): Awaitable<BookingDraft>;
  confirm(account: AuthAccount, id: string, method: PaymentMethod): Awaitable<Booking>;
  bookings(account: AuthAccount): Awaitable<Booking[]>;
  booking(account: AuthAccount, id: string): Awaitable<Booking>;
  cancel(account: AuthAccount, id: string): Awaitable<Booking>;
  review(account: AuthAccount, id: string, rating: number, comment: string): Awaitable<Booking>;
  favorites(account: AuthAccount): Awaitable<string[]>;
  toggleFavorite(account: AuthAccount, venueId: string): Awaitable<string[]>;
  dashboard(account: AuthAccount, date: string): Awaitable<Dashboard>;
  adminDashboard(account: AuthAccount): Awaitable<AdminDashboard>;
  setVenueStatus(account: AuthAccount, id: string, status: Venue['status']): Awaitable<Venue>;
}
