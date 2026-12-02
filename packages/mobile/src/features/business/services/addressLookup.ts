import { api } from '../../live/api';
import type { EnderecoGeocodificadoResponse } from '../../live/contracts';
export async function findAddresses(address: string, neighborhood: string, city: string, state: string) {
  const endereco=[address,neighborhood,city,state].map(x=>x.trim()).filter(Boolean).join(', ');
  const results=await api.call<EnderecoGeocodificadoResponse[]>('buscar',{query:{endereco}});
  return results.filter(x=>Number.isFinite(x.latitude)&&Number.isFinite(x.longitude));
}
