import { api } from '../../live/api';
import type { EnderecoGeocodificadoResponse } from '../../live/contracts';
export async function findAddresses(address: string, neighborhood: string, city: string, state: string) {
  const endereco=[address,neighborhood,city,state].map(x=>x.trim()).filter(Boolean).join(', ');
  const results=await api.call<EnderecoGeocodificadoResponse[]>('buscar',{query:{endereco}});
  return results.filter(x=>Number.isFinite(x.latitude)&&Number.isFinite(x.longitude));
}
export async function findAddressesByCep(cep: string) {
  const digits = cep.replace(/\D/g, '');
  if (digits.length !== 8) throw new Error('Informe um CEP com 8 dígitos.');
  const results = await api.call<EnderecoGeocodificadoResponse[]>('buscar', { query: { endereco: `${digits.slice(0, 5)}-${digits.slice(5)}, Brasil` } });
  return results.filter(x => Number.isFinite(x.latitude) && Number.isFinite(x.longitude));
}
