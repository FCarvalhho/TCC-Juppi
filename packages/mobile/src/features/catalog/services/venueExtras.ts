import type {createLiveClient} from '../../live/client';
export async function venueExtras(api:Pick<ReturnType<typeof createLiveClient>,'call'>,id:string,date:string){
 const [reputation,availability]=await Promise.allSettled([
  api.call<{media?:number;quantidadeAvaliacoes?:number}>('quadra',{params:{quadra:id}}),
  api.call<unknown[]>('disponibilidade',{params:{id},query:{data:date}}),
 ]);
 return {
  rating:reputation.status==='fulfilled'?reputation.value.media??0:0,
  reviewCount:reputation.status==='fulfilled'?reputation.value.quantidadeAvaliacoes??0:0,
  reputationUnavailable:reputation.status==='rejected',
  availableToday:availability.status==='fulfilled'&&availability.value.length>0,
  availabilityUnavailable:availability.status==='rejected',
 };
}
