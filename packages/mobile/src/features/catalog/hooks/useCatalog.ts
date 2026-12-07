import { useEffect, useCallback, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { Coordinates } from '../lib/geo';
import { readDeviceLocation } from '../services/deviceLocationService';
import { filterVenues, type CatalogSort } from '../services/catalogFilters';
import type { CatalogService, CatalogSnapshot, SportCategory, Venue } from '../types/catalog';

export type { CatalogSort } from '../services/catalogFilters';

export function useCatalog(service: CatalogService) {
  const lastLocation = useRef<Coordinates | null>(null);
  const requestId = useRef(0);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice,setNotice]=useState('');
  const [sports,setSports]=useState<CatalogSnapshot['sports']>([]);
  const load=useCallback(async(term:string):Promise<CatalogSnapshot>=>{if(term&&service.searchWithStatus)return service.searchWithStatus(term);if(service.listWithStatus)return service.listWithStatus();const venues=await service.list();return {venues,notice:'',sports:[...new Set(venues.flatMap(v=>v.categories))].map(value=>({value,label:value}))};},[service]);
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
    const current=++requestId.current;
    await Promise.resolve();
    setLoading(true);
    setError('');
    try {const result=await load(query.trim());if(current===requestId.current){setVenues(result.venues);setNotice(result.notice);setSports(result.sports);} }
    catch { if(current===requestId.current)setError('Não foi possível carregar os espaços.'); }
    finally { if(current===requestId.current)setLoading(false); }
  },[load,query]);

  useEffect(() => {
    const requests=requestId;
    const timer=setTimeout(()=>{void reload();},query.trim()?300:0);
    return () => {clearTimeout(timer);requests.current++;};
  }, [reload,query]);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') void reload(); });
    return () => subscription.remove();
  }, [reload]);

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

  function clearLocation() { setLocation(null); setSort('recommended'); setLocationMessage(''); }
  function chooseAvailability(value: boolean) { setAvailableOnly(value); if (value) void reload(); }
  function clearFilters() {
    setQuery(''); setNeighborhood(''); setCategory(null); setAvailableOnly(false);
    setMaxPrice(null); setSort('recommended'); setLocation(null); setLocationMessage(''); setRadiusKm(10);
  }

  const filtered = useMemo(() => filterVenues(venues, {query,neighborhood,category,availableOnly,maxPrice,sort,location,radiusKm}),
  [venues, query, neighborhood, category, availableOnly, maxPrice, sort, location, radiusKm]);

  return { filtered, loading, error, notice, sports, reload, clearFilters, query, setQuery, neighborhood, setNeighborhood,
    category, setCategory, availableOnly, setAvailableOnly:chooseAvailability, maxPrice, setMaxPrice, sort, setSort, location, radiusKm, setRadiusKm,
    locating, locationMessage, useCurrentLocation, clearLocation };
}
