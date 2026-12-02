import { api } from '../live/api';
import { account,courts,venue,ownerBookings,metrics,cancelOwner,updateCourt } from '../integration/domain';
import type { VenueUpdate } from '../../types/api';
export const managementService={
 async venues(_signal?:AbortSignal){_signal?.throwIfAborted();return Promise.all((await courts(true)).map(async row=>{const rep=await api.call<{media?:number;quantidadeAvaliacoes?:number}>('quadra',{params:{quadra:row.court.id!}});return {...venue(row),rating:rep.media??0,reviewCount:rep.quantidadeAvaliacoes??0,photos:['/illustrations/football.jpg']};}));},
 bookings:ownerBookings,
 async dashboard(date:string,_signal?:AbortSignal){_signal?.throwIfAborted();const bookings=(await ownerBookings()).filter(b=>b.date===date);return {date,account:account(await api.session()),venues:await this.venues(),bookings,metrics:metrics(bookings)};},
 cancel:cancelOwner,
 async updateVenue(id:string,input:VenueUpdate){await updateCourt(id,input.name,input.pricePerHour);const updated=(await this.venues()).find(v=>v.id===id);if(!updated)throw new Error('Quadra não encontrada.');return updated;}
};
