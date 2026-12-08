import type {BeneficioReservaResponse,CancelamentoPrevistoResponse,PreviaReservaOnlineResponse} from '../../live/contracts';
import type { SportCategory } from '../../catalog/types/catalog';

export type PaymentMethod = 'pix' | 'card';
export type BookingStatus = 'confirmed' | 'cancelled' | 'pending' | 'completed' | 'expired' | 'absent' | 'rejected';
export type BookingDraft = {
  id: string;
  method?:PaymentMethod;
  venueId: string;
  venueName: string;
  neighborhood: string;
  sport: SportCategory;
  date: string;
  time: string;
  timeZone?: string;
  durationHours: number;
  pricePerHour: number;
  total: number; unit?:'POR_HORA'|'POR_SESSAO';preview?:PreviaReservaOnlineResponse;benefitId?:string;
  contactName?: string;
  contactEmail?: string;
};
export type Booking = BookingDraft & {
  startsAt?: string; modality?: 'ONLINE' | 'PRESENCIAL';
  receiptStatus?:string; receivedAmount?:number; status: BookingStatus; statusLabel?: string; paymentUrl?: string; checkoutId?: string; expiresAt?:string; paymentEnvironment?:string; paymentNotice?:string;
  paymentMethod: PaymentMethod | 'unknown';
  contactName: string;
  contactEmail: string;
  review?: { rating: number; comment: string };
};

export type BookingService = {
  availableSlots(venueId: string, date: string, durationHours: number): Promise<string[]>;
  createDraft(input: Omit<BookingDraft, 'id' | 'total'>): Promise<BookingDraft>;
  getDraft(id: string): Promise<BookingDraft | null>;
  benefits(draftId:string):Promise<BeneficioReservaResponse[]>;
  applyBenefit(draftId:string,benefitId?:string):Promise<BookingDraft>;
  confirm(draftId: string, method: PaymentMethod): Promise<Booking>;
  resumeCheckout(checkoutId:string,reservationId?:string):Promise<Booking>;
  get(id: string): Promise<Booking | null>;
  list(): Promise<Booking[]>;
  previewCancel(id:string):Promise<CancelamentoPrevistoResponse>;
  cancel(id: string): Promise<void>;
  review(id: string, rating: number, comment: string): Promise<void>;
};
