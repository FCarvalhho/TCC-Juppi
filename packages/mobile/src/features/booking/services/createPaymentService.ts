import type { BeneficioReservaResponse,CancelamentoPrevistoResponse,CheckoutOnlineResponse,PreviaReservaOnlineResponse,ReservaResponse } from '../../live/contracts';
import type { BookingDraft,BookingService,PaymentMethod } from '../types/booking';

type StoredDraft=BookingDraft & {inicio:string;esporteId:number;key?:string;checkoutId?:string;method?:PaymentMethod;createdAt:number};
type Dependencies={api:Pick<ReturnType<typeof import('../../live/client').createLiveClient>,'call'|'operationKey'>;storage:{get:(key:string)=>Promise<string|null>;set:(key:string,value:string)=>Promise<void>};domain:Pick<typeof import('../../integration/domain'),'booking'|'check'|'courts'|'bookingInArena'|'loadSports'|'selectedStart'|'slots'|'sportId'>;allPages:typeof import('../../live/pagination').allPages};
export function createPaymentService(deps:Dependencies){
const {api,allPages,storage:checkoutStorage}=deps;
const {booking,check,courts,loadSports,selectedStart,slots,sportId}=deps.domain;
const bookingInArena=deps.domain.bookingInArena??(async (row:ReservaResponse)=>booking(row));
let identity='';
const running=new Map<string,ReturnType<typeof present>>();
function setBookingIdentity(id:string){if(identity!==id)running.clear();identity=id;}
function clearBookingIdentity(){identity='';running.clear();}
function ensureIdentity(expected:string){if(!expected||identity!==expected)throw new Error('A conta mudou durante a operação. Entre na conta original para consultar o pagamento.');}
function storageKey(kind:string,id:string){if(!identity)throw new Error('Entre novamente para continuar.');return `juppi.booking.${identity}.${kind}.${id}`;}
async function saveDraft(draft:StoredDraft){await checkoutStorage.set(storageKey('draft',draft.id),JSON.stringify(draft));}
async function loadDraft(id:string){const raw=await checkoutStorage.get(storageKey('draft',id));if(!raw)return null;try{const draft=JSON.parse(raw) as StoredDraft;if(draft.id!==id)return null;return draft;}catch{return null;}}
async function checkoutId(reserva:string){const id=await checkoutStorage.get(storageKey('checkout',reserva));if(!id)throw new Error('Para acompanhar ou cancelar este pagamento, use o dispositivo em que ele foi iniciado. Se não tiver acesso, procure a equipe Juppi.');return id;}
async function remember(checkout:CheckoutOnlineResponse,timeZone?:string){if(checkout.id&&checkout.reserva?.id){await checkoutStorage.set(storageKey('checkout',checkout.reserva.id),checkout.id);if(timeZone)await checkoutStorage.set(storageKey('zone',checkout.reserva.id),timeZone);}}
async function present(checkout:CheckoutOnlineResponse,timeZone?:string){if(!checkout.reserva)throw new Error('Não foi possível consultar a reserva deste pagamento.');return {...await bookingInArena(checkout.reserva,timeZone),unit:checkout.reserva.condicoes?.unidadeCobranca,paymentMethod:checkout.metodo==='PIX'?'pix' as const:'card' as const,paymentUrl:checkout.urlPagamento,checkoutId:checkout.id,expiresAt:checkout.expiraEm,paymentEnvironment:checkout.ambiente,paymentNotice:checkout.avisoPagamento};}

const paymentService:BookingService={
  availableSlots:slots,
  async createDraft(input){
    const actor=identity;
    const row=(await courts()).find(item=>item.court.id===input.venueId);
    if(!row)throw new Error('Espaço não encontrado.');
    const inicio=await selectedStart(input.venueId,input.date,input.durationHours,input.time),esporteId=await sportId(input.sport);
    const unit=row.court.unidadeCobranca??'POR_HORA';
    const preview=await api.call<PreviaReservaOnlineResponse>('prever',{body:{quadraId:input.venueId,esporteId,inicio,...(unit==='POR_HORA'?{quantidadeHoras:input.durationHours}:{}),...(input.benefitId?{beneficioId:input.benefitId}:{})}});
    const draft:StoredDraft={...input,id:await api.operationKey(),inicio,esporteId,unit,createdAt:Date.now(),durationHours:(preview.duracaoMinutos??input.durationHours*60)/60,total:preview.valorAPagar??0,pricePerHour:preview.precoUnitario??0,preview};
    ensureIdentity(actor);await saveDraft(draft);return draft;
  },
  getDraft:loadDraft,
  async benefits(id){const draft=await loadDraft(id);if(!draft)return [];const row=(await courts()).find(item=>item.court.id===draft.venueId);return (await allPages<BeneficioReservaResponse>('beneficios')).filter(item=>item.arenaId===row?.arena.id&&!item.reservaConsumidaId&&!item.reservaRetidaId&&Date.parse(item.expiraEm??'')>Date.now());},
  async applyBenefit(id,benefitId){const actor=identity;const draft=await loadDraft(id);if(!draft)throw new Error('Selecione o horário novamente.');if(draft.key)throw new Error('O pagamento já foi iniciado. Consulte a reserva antes de alterar.');const preview=await api.call<PreviaReservaOnlineResponse>('prever',{body:{quadraId:draft.venueId,esporteId:draft.esporteId,inicio:draft.inicio,...(draft.unit==='POR_SESSAO'?{}:{quantidadeHoras:draft.durationHours}),...(benefitId?{beneficioId:benefitId}:{})}});const updated={...draft,benefitId,preview,total:preview.valorAPagar??0};ensureIdentity(actor);await saveDraft(updated);return updated;},
  async confirm(id,method){
    const actor=identity;
    const existing=running.get(id);if(existing)return existing;
    const task=(async()=>{
      const draft=await loadDraft(id);if(!draft)throw new Error('Selecione o horário novamente.');
      ensureIdentity(actor);
      if(draft.checkoutId){const checkout=await api.call<CheckoutOnlineResponse>('sincronizar',{params:{checkout:draft.checkoutId}});ensureIdentity(actor);await remember(checkout,draft.timeZone);return present(checkout,draft.timeZone);}
      if(draft.method&&draft.method!==method)throw new Error('Há uma tentativa de pagamento em andamento. Continue com a forma selecionada para consultar o resultado.');
      draft.key??=await api.operationKey();draft.method=method;
      // Persiste a chave antes do POST: uma resposta perdida deve repetir a mesma operação.
      ensureIdentity(actor);await saveDraft(draft);ensureIdentity(actor);
      const checkout=await api.call<CheckoutOnlineResponse>('iniciar',{key:draft.key,body:{quadraId:draft.venueId,esporteId:draft.esporteId,inicio:draft.inicio,...(draft.unit==='POR_SESSAO'?{}:{quantidadeHoras:draft.durationHours}),metodo:method==='pix'?'PIX':'CARTAO_CREDITO',...(draft.benefitId?{beneficioId:draft.benefitId}:{})}});
      ensureIdentity(actor);draft.checkoutId=checkout.id;await saveDraft(draft);ensureIdentity(actor);await remember(checkout,draft.timeZone);return present(checkout,draft.timeZone);
    })();running.set(id,task);try{return await task;}finally{running.delete(id);}
  },
  async resumeCheckout(id,reservationId){const actor=identity;ensureIdentity(actor);if(reservationId){const original=await api.call<CheckoutOnlineResponse>('consultar_4',{params:{checkout:id}});ensureIdentity(actor);if(original.reserva?.id!==reservationId)throw new Error('Esta referência pertence a outra reserva. Confira os dados.');}await loadSports();const checkout=await api.call<CheckoutOnlineResponse>('sincronizar',{params:{checkout:id}});ensureIdentity(actor);if(reservationId&&checkout.reserva?.id!==reservationId)throw new Error('Pagamento incompatível com esta reserva.');await remember(checkout);return present(checkout);},
  async get(id){const actor=identity;await loadSports();ensureIdentity(actor);const linked=await checkoutStorage.get(storageKey('checkout',id));if(linked){const checkout=await api.call<CheckoutOnlineResponse>('sincronizar',{params:{checkout:linked}});ensureIdentity(actor);const timeZone=await checkoutStorage.get(storageKey('zone',id));await remember(checkout);return present(checkout,timeZone??undefined);}const result=await bookingInArena(await api.call<ReservaResponse>('consultar_3',{params:{id}}));return {...result,...(result.status==='pending'?{paymentNotice:'Recupere este pagamento com a referência ou com o link de retorno do dispositivo original.'}:{})};},
  async list(){await loadSports();return Promise.all((await allPages<ReservaResponse>('minhas')).map(row=>bookingInArena(row)));},
  async previewCancel(id){return api.call<CancelamentoPrevistoResponse>('preverCancelamento',{params:{checkout:await checkoutId(id)}});},
  async cancel(id){const checkout=await checkoutId(id);const preview=await this.previewCancel(id);if(!preview.permitido)throw new Error(preview.aviso??'Esta reserva não pode ser cancelada.');await api.call('cancelar',{params:{checkout},body:{motivo:'Cancelamento solicitado pelo atleta.'}});},
  async review(id,rating,comment){const body={reservaId:id,nota:rating,comentario:comment};check('NovaAvaliacaoRequest',body);await api.call('registrar_1',{body});},
};

return {service:paymentService,setIdentity:setBookingIdentity,clearIdentity:clearBookingIdentity};
}
