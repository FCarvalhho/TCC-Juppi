import {allPages} from '../live/pagination';
import type { AdminDashboard, Venue } from '../../types/api';
import type { ArenaAdministrativaResponse, ProprietarioResponse } from '../live/contracts';
import { api as core } from '../live/api';
export const adminService={
 async dashboard(_signal?:AbortSignal):Promise<AdminDashboard>{
  _signal?.throwIfAborted();
  const [arenaResult,ownerResult]=await Promise.allSettled([allPages<ArenaAdministrativaResponse>('arenas_2'),allPages<ProprietarioResponse>('proprietarios')]);
  if(arenaResult.status==='rejected'&&ownerResult.status==='rejected')throw new Error('Não foi possível carregar o painel. Tente novamente.');
  const arenas=arenaResult.status==='fulfilled'?arenaResult.value:[],owners=ownerResult.status==='fulfilled'?ownerResult.value:[];
  const unavailable={arenas:arenaResult.status==='rejected',owners:ownerResult.status==='rejected'};
  return {unavailable,date:new Date().toISOString().slice(0,10),metrics:{venues:unavailable.arenas?null:arenas.length,activeVenues:unavailable.arenas?null:arenas.filter(a=>a.situacao==='PUBLICADA').length,accounts:unavailable.owners?null:owners.length,confirmedBookings:0},venues:arenas.map(a=>({id:a.id!,name:a.nome??'',neighborhood:a.endereco??'',city:a.cidade??'',latitude:0,longitude:0,categories:[],pricePerHour:0,rating:0,reviewCount:0,availableToday:false,photos:['/juppi.png'],amenities:[],status:a.situacao==='PUBLICADA'?'active':'inactive'})),accounts:owners.map(o=>({id:o.id!,name:o.razaoSocial??'',email:'Não fornecido pela API',role:'owner'}))};
 },
 async setVenueStatus(id:string,status:Venue['status']){return core.call(status==='active'?'aprovarArena':'rejeitarArena',{params:{id}});}
};
