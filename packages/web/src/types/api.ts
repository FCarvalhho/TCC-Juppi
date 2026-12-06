// Modelos HTTP usados pelo web; a validação das requisições pertence ao BFF.
export type UserRole = 'athlete' | 'owner' | 'admin';
export type SportCategory = string;
export type PaymentMethod = 'pix' | 'card';
export type BookingStatus = 'confirmed' | 'cancelled' | 'pending' | 'completed' | 'expired' | 'absent' | 'rejected';
export type DataMode = 'live';

export type AuthAccount = {
  id: string; email: string; name: string; role: UserRole; arenaName?: string;
};
export type LoginCredentials = { email: string; password: string };
export type WebSession = { account: AuthAccount; csrfToken: string };

export type Venue = {
  id: string; arenaId?: string; name: string; courtName?: string; neighborhood: string; city: string;
  photoUrl?: string | null;
  latitude: number; longitude: number; categories: SportCategory[];
  pricePerHour: number; unit?: 'POR_HORA' | 'POR_SESSAO'; sessionMinutes?:number; rating: number; reviewCount: number; reputationUnavailable?: boolean;
  availableToday: boolean; photos: string[]; amenities: string[];
  status: 'active' | 'inactive';
};
export type BookingDraft = {
  id: string; venueId: string; venueName: string; neighborhood: string;
  sport: SportCategory; date: string; time: string; durationHours: number;
  pricePerHour: number; total: number; contactName?: string; contactEmail?: string;
};
export type Booking = BookingDraft & {
  startsAt?: string; modality?: 'ONLINE' | 'PRESENCIAL';
  receiptStatus?:string; receivedAmount?:number; status: BookingStatus; statusLabel?: string; paymentMethod: PaymentMethod | 'unknown';
  contactName: string; contactEmail: string;
  review?: { rating: number; comment: string };
};
// Preços, nomes e total são calculados no servidor.
export type CreateDraftInput = {
  venueId: string; sport: SportCategory; date: string; time: string; durationHours: number;
};
export type BookingContact = { name: string; email: string };
export type VenueUpdate = { name: string; pricePerHour: number };
export type Dashboard = {
  date: string; account: AuthAccount; venues: Venue[]; bookings: Booking[];
  metrics: { confirmed: number; cancelled: number; reservedHours: number; bookedValue: number };
};
export type AdminDashboard = {
  date: string;
  metrics: { venues: number|null; activeVenues: number|null; accounts: number|null; confirmedBookings: number };
  unavailable?:{arenas:boolean;owners:boolean};
  venues: Venue[];
  accounts: AuthAccount[];
};

export type ApiMeta = { requestId: string; mode: DataMode };
export type ApiSuccess<T> = { data: T; meta: ApiMeta };
export type ApiFailure = { error: { code: string; message: string }; meta: ApiMeta };
export type ApiResult<T> = ApiSuccess<T> | ApiFailure;
export const CATEGORY_LABELS: Record<SportCategory, string> = {
  futebol: 'Futebol', 'beach-tennis': 'Beach tennis', volei: 'Vôlei',
};
