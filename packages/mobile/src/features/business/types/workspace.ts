import type { AuthAccount } from '../../auth/types/auth';
import type { Booking } from '../../booking/types/booking';
import type { BusinessService, BusinessVenue } from './business';
import type { SportCategory } from '../../catalog/types/catalog';

export type ManagedVenue = BusinessVenue & {
  id: string; arenaId: string; arenaName: string; categories: SportCategory[];
  courtActive: boolean; arenaActive: boolean; publicationStatus: string;
};
export type WorkspaceDashboard = {
  date: string;
  venues: ManagedVenue[];
  bookings: Booking[];
  metrics: { confirmed: number; cancelled: number; reservedHours: number; bookedValue: number };
};
export type OwnerWorkspaceService = {
  listVenues(): Promise<ManagedVenue[]>;
  listBookings(): Promise<Booking[]>;
  dashboard(date: string): Promise<WorkspaceDashboard>;
  cancelBooking(id: string, details: { motivo: string; percentualBeneficio?: number; validadeSemanas?: number }): Promise<void>;
  form(venueId?: string): BusinessService;
};
export type WorkspaceServiceFactory = (account: AuthAccount) => OwnerWorkspaceService;
