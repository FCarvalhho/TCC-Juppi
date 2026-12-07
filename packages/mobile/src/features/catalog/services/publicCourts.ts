import type {createLiveClient} from '../../live/client';
import type {ArenaResponse,QuadraGerenciadaResponse} from '../../live/contracts';
import type {allPages} from '../../live/pagination';
import { groupCourtModalities } from './groupCourtModalities';

export async function publicCourts(api:Pick<ReturnType<typeof createLiveClient>,'call'>,pages:typeof allPages,matchingArenas?:ArenaResponse[]){
 const arenas=matchingArenas??await pages<ArenaResponse>('arenas_1');
 const uniqueArenas=[...new Map(arenas.filter(arena=>arena.id).map(arena=>[arena.id,arena])).values()];
 const results=await Promise.allSettled(uniqueArenas.map(async arena=>{
  const courts=await api.call<QuadraGerenciadaResponse[]>('quadras_1',{params:{id:arena.id!}});
  return groupCourtModalities(courts).map(court=>({arena,court}));
 }));
 const failed=results.filter(result=>result.status==='rejected').length;
 if(failed&&failed===uniqueArenas.length)throw new Error('Não foi possível consultar as quadras. Tente novamente.');
 const seen=new Set<string>();
 const rows=results.flatMap(result=>result.status==='fulfilled'?result.value:[]).filter(({court})=>{
  if(!court.id||seen.has(court.id))return false;
  seen.add(court.id);return true;
 });
 return {rows,failed};
}
