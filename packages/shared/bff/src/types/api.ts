// Tipos internos do BFF. Os clientes acessam o contrato pela API HTTP.
export type UserRole = 'athlete' | 'owner' | 'admin';
export type SportCategory = 'futebol' | 'beach-tennis' | 'volei';
export type PaymentMethod = 'pix' | 'card';
export type BookingStatus = 'confirmed' | 'cancelled';
export type DataMode = 'demo';

export type AuthAccount = {
  id: string; email: string; name: string; role: UserRole; arenaName?: string;
};
export type LoginCredentials = { email: string; password: string };
export type WebSession = { account: AuthAccount; csrfToken: string };
export type MobileSession = { account: AuthAccount; accessToken: string; expiresAt: string };

export type Venue = {
  id: string; name: string; neighborhood: string; city: string;
  latitude: number; longitude: number; categories: SportCategory[];
  pricePerHour: number; rating: number; reviewCount: number;
  availableToday: boolean; photos: string[]; amenities: string[];
  status: 'active' | 'inactive';
};
export type BookingDraft = {
  id: string; venueId: string; venueName: string; neighborhood: string;
  sport: SportCategory; date: string; time: string; durationHours: number;
  pricePerHour: number; total: number; contactName?: string; contactEmail?: string;
};
export type Booking = BookingDraft & {
  status: BookingStatus; paymentMethod: PaymentMethod;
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
  metrics: { venues: number; activeVenues: number; accounts: number; confirmedBookings: number };
  venues: Venue[];
  accounts: AuthAccount[];
};

export type ApiMeta = { requestId: string; mode: DataMode };
export type ApiSuccess<T> = { data: T; meta: ApiMeta };
export type ApiFailure = { error: { code: string; message: string }; meta: ApiMeta };
export type ApiResult<T> = ApiSuccess<T> | ApiFailure;
