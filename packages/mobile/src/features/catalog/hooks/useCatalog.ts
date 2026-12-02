import { useEffect, useCallback, useMemo, useRef, useState } from 'react';
import { distanceKm, type Coordinates } from '../lib/geo';
import { readDeviceLocation } from '../services/deviceLocationService';
import type { CatalogService, CatalogSnapshot, SportCategory, Venue } from '../types/catalog';

export type CatalogSort = 'recommended' | 'price-low' | 'price-high' | 'distance';

export function useCatalog(service: CatalogService) {
  const lastLocation = useRef<Coordinates | null>(null);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice,setNotice]=useState('');
  const [sports,setSports]=useState<CatalogSnapshot['sports']>([]);
  const load=useCallback(async():Promise<CatalogSnapshot>=>{if(service.listWithStatus)return service.listWithStatus();const venues=await service.list();return {venues,notice:'',sports:[...new Set(venues.flatMap(v=>v.categories))].map(value=>({value,label:value}))};},[service]);
  const [query, setQuery] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [category, setCategory] = useState<SportCategory | null>(null);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [sort, setSort] = useState<CatalogSort>('recommended');
  const [location, setLocation] = useState<Coordinates | null>(null);
  const [radiusKm, setRadiusKm] = useState(10);
  const [locating, setLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState('');

  const reload=useCallback(async()=>{
    await Promise.resolve();
    setLoading(true);
    setError('');
    try {const result=await load();setVenues(result.venues);setNotice(result.notice);setSports(result.sports); }
    catch { setError('Não foi possível carregar os espaços.'); }
    finally { setLoading(false); }
  },[load]);

  useEffect(() => {
    let active = true;
    load().then(result => { if (active) {setVenues(result.venues);setNotice(result.notice);setSports(result.sports);} })
      .catch(() => { if (active) setError('Não foi possível carregar os espaços.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [load]);

  async function useCurrentLocation(forceRefresh = false) {
    if (!forceRefresh && lastLocation.current) {
      setLocation(lastLocation.current);
      setLocationMessage('Usando a última localização obtida.');
      return;
    }
    setLocating(true);
    setLocationMessage('');
    try {
      const result = await readDeviceLocation({ requestPermission: true, forceRefresh });
      if (result.status === 'ready') {
        lastLocation.current = result.coordinates;
        setLocation(result.coordinates);
        if (result.recent) setLocationMessage('Usando localização recente do dispositivo.');
      } else if (result.status === 'denied') {
        setLocationMessage('Permissão de localização negada. A busca por bairro continua disponível.');
      } else if (result.status === 'timeout') {
        setLocationMessage('O GPS demorou para responder. Tente novamente ou busque por bairro.');
      } else {
        setLocationMessage('Não foi possível obter sua localização. Tente novamente ou busque por bairro.');
      }
    } finally { setLocating(false); }
  }

  function clearLocation() { setLocation(null); setLocationMessage(''); }

  const filtered = useMemo(() => venues.filter((venue) => {
    const term = query.trim().toLocaleLowerCase('pt-BR');
    const area = neighborhood.trim().toLocaleLowerCase('pt-BR');
    return (!term || `${venue.name} ${venue.neighborhood} ${venue.categories.join(' ')}`.toLocaleLowerCase('pt-BR').includes(term))
      && (!area || venue.neighborhood.toLocaleLowerCase('pt-BR').includes(area))
      && (!category || venue.categories.includes(category))
      && (!availableOnly || venue.availableToday)
      && (maxPrice === null || venue.pricePerHour <= maxPrice)
      && (!location || distanceKm(location, venue) <= radiusKm);
  }).sort((a, b) => sort === 'price-high' ? b.pricePerHour - a.pricePerHour
    : sort === 'price-low' ? a.pricePerHour - b.pricePerHour
      : sort === 'distance' && location ? distanceKm(location, a) - distanceKm(location, b)
        : Number(b.availableToday) - Number(a.availableToday) || a.pricePerHour - b.pricePerHour),
  [venues, query, neighborhood, category, availableOnly, maxPrice, sort, location, radiusKm]);

  return { filtered, loading, error, notice, sports, reload, query, setQuery, neighborhood, setNeighborhood,
    category, setCategory, availableOnly, setAvailableOnly, maxPrice, setMaxPrice, sort, setSort, location, radiusKm, setRadiusKm,
    locating, locationMessage, useCurrentLocation, clearLocation };
}
