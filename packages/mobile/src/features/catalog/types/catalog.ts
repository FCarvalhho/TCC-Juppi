import type { ImageSourcePropType } from 'react-native';

export type SportCategory = string;
export type SportIcon = 'target' | 'basketball' | 'tennis' | 'soccer' | 'volleyball' | 'kart' | 'paintball' | 'sports';

// Modelo de apresentação nativo; o adaptador HTTP converterá URLs em { uri }.
export type Venue = {
  id: string; arenaId?:string; timeZone?:string;
  name: string;
  neighborhood: string;
  city: string;
  latitude: number;
  longitude: number;
  categories: SportCategory[];
  pricePerHour: number; unit?: 'POR_HORA' | 'POR_SESSAO'; sessionMinutes?:number;
  reputationUnavailable?:boolean; availabilityUnavailable?:boolean;
  rating: number;
  reviewCount: number;
  availableToday: boolean;
  photos: ImageSourcePropType[];
  amenities: string[];
  mapReference?: { label: string; searchQuery: string };
};

export type CatalogSnapshot={venues:Venue[];notice:string;sports:{value:SportCategory;label:string;icone?:SportIcon}[]};
export type CatalogService = {
  listWithStatus?():Promise<CatalogSnapshot>;
  searchWithStatus?(term:string):Promise<CatalogSnapshot>;
  list(): Promise<Venue[]>;
  getById(id: string): Promise<Venue | null>;
};


export const CATEGORY_LABELS: Record<SportCategory, string> = {
  futebol: 'Futebol',
  'beach-tennis': 'Beach tennis',
  volei: 'Vôlei',
};
