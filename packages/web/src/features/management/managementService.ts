import { api } from '../live/api';
import { managedReputation } from './managedReputation';
import { account,courts,venue,ownerBookings,metrics,cancelOwner,updateCourt } from '../integration/domain';
import type { VenueUpdate } from '../../types/api';
export const managementService={
 async venues(_signal?:AbortSignal){_signal?.throwIfAborted();return Promise.all((await courts(true)).map(async row=>{const rep=await managedReputation(row.arena.situacao==='PUBLICADA'&&row.court.ativa!==false,()=>api.call('quadra',{params:{quadra:row.court.id!}}));const item=venue(row);const courtPhoto=(row.court as typeof row.court & {fotoUrl?:string}).fotoUrl;let photo=item.photoUrl;if(photo && (row.arena.situacao!=='PUBLICADA'||row.court.ativa===false))try{photo=await api.catalogPhoto(courtPhoto?'court':'arena',courtPhoto?row.court.id!:row.arena.id!);}catch{photo=null;}return {...item,...rep,photos:[photo??'/illustrations/football.jpg']};}));},
 bookings:ownerBookings,
 async dashboard(date:string,_signal?:AbortSignal){_signal?.throwIfAborted();const bookings=(await ownerBookings()).filter(b=>b.date===date);return {date,account:account(await api.session()),venues:await this.venues(),bookings,metrics:metrics(bookings)};},
 cancel:cancelOwner,
 async updateVenue(id:string,input:VenueUpdate){await updateCourt(id,input.name,input.pricePerHour);const updated=(await this.venues()).find(v=>v.id===id);if(!updated)throw new Error('Quadra não encontrada.');return updated;}
};
