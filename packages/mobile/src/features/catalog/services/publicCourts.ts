import type {createLiveClient} from '../../live/client';
import type {ArenaResponse,QuadraGerenciadaResponse} from '../../live/contracts';
import type {allPages} from '../../live/pagination';

export async function publicCourts(api:Pick<ReturnType<typeof createLiveClient>,'call'>,pages:typeof allPages){
 const arenas=await pages<ArenaResponse>('arenas_1');
 const results=await Promise.allSettled(arenas.map(async arena=>{
  const courts=await api.call<QuadraGerenciadaResponse[]>('quadras_1',{params:{id:arena.id!}});
  return courts.map(court=>({arena,court}));
 }));
 const failed=results.filter(result=>result.status==='rejected').length;
 if(failed&&failed===arenas.length)throw new Error('Não foi possível consultar as quadras. Tente novamente.');
 return {rows:results.flatMap(result=>result.status==='fulfilled'?result.value:[]),failed};
}
