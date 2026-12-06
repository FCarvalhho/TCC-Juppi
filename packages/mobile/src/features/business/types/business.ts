import type { SportCategory } from '@/src/features/catalog/types/catalog';

export type BusinessVenue = {
  photoUri?: string;
  name: string; timeZone?:string; state?: string; latitude?: string; longitude?: string;
  neighborhood: string;
  city: string;
  address: string;
  sport: SportCategory;
  pricePerHour: number;
  unit?: 'POR_HORA' | 'POR_SESSAO';
  description: string;
  amenities: string[];
  imageKey: 'football' | 'beach' | 'volleyball';
  submitted: boolean;
};

export type BusinessService = {
  get(): Promise<BusinessVenue>;
  listSports(): Promise<{value: SportCategory; label: string}[]>;
  update(changes: Partial<BusinessVenue>): Promise<BusinessVenue>;
  submit(photos?: { arena?: FormData; court?: FormData }): Promise<BusinessVenue>;
};
