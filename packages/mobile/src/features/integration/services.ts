import { registrationPayload } from '../registration/services/registrationPayload';
import {publicCourts} from '../catalog/services/publicCourts';
import {groupCourtModalities} from '../catalog/services/groupCourtModalities';
import {allPages} from '../live/pagination';
import {venueExtras} from '../catalog/services/venueExtras';
import {paymentService,setBookingIdentity,clearBookingIdentity} from '../booking/services/paymentService';
import { api, publicCatalogPhotoUrl } from '../live/api';
import { account, cancelOwner, category, check, courts, metrics, ownerBookings, loadSports, loadPublicSports, sportId, updateCourt, venue } from './domain';
import type { AuthService, AuthAccount } from '../auth/types/auth';
import type { RegistrationService } from '../registration/types/registration';
import type { CatalogService, CatalogSnapshot } from '../catalog/types/catalog';
import { catalogImages } from '../catalog/services/catalogImages';

import type { BusinessService, BusinessVenue } from '../business/types/business';
import type { WorkspaceServiceFactory } from '../business/types/workspace';
import type { ArenaResponse, QuadraGerenciadaResponse,  } from '../live/contracts';

export async function currentAccount(): Promise<AuthAccount> {
  const profile=await api.session();setBookingIdentity(profile.usuarioId??'');const a = account(profile);
  if (a.role === 'admin') throw new Error('Use o painel web para acessar a administração.');
  return { ...a, role: a.role };
}
export const authService: AuthService = { async login({ email, password }) {
  try { clearBookingIdentity();const profile = await api.login({ email: email.trim().toLowerCase(), senha: password }); setBookingIdentity(profile.usuarioId??'');const a = account(profile);
    if (a.role === 'admin') { await api.logout(); return { ok:false, message:'Use o painel web para a administração.' }; }
    return { ok:true, account: { ...a, role:a.role }, message:'Login realizado.' };
  } catch(e) { return { ok:false, message:e instanceof Error ? e.message : 'Não foi possível entrar.' }; }
} };
export const registrationService: RegistrationService = { async register(p) {
  const body = registrationPayload(p);
  check(p.role === 'owner' ? 'CadastroProprietarioRequest' : 'CadastroAtletaRequest', body);
  await api.call(p.role === 'owner' ? 'cadastrarProprietario' : 'cadastrarAtleta', {body});
  return {ok:true,message:p.role==='athlete'?'Conta criada. Entre com seu e-mail e senha. Você pode adicionar sua foto em Editar cadastro.':'Conta criada. Entre com seu e-mail e senha. A publicação dos espaços depende da aprovação do gestor e da arena.'};
} };
const courtArenas=new Map<string,string>();
async function presentVenue(row:Awaited<ReturnType<typeof courts>>[number]){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:row.arena.fusoHorario??'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
 const date=['year','month','day'].map(type=>parts.find(p=>p.type===type)?.value).join('-');
 courtArenas.set(row.court.id!,row.arena.id!);
 const details=venue(row);const photo=publicCatalogPhotoUrl(details.photoUrl);
 return {...details,...await venueExtras(api,row.court.id!,date),photos:[photo?{uri:photo}:catalogImages[category(row.court.esporte)==='beach-tennis'?'beach':category(row.court.esporte)==='volei'?'volleyball':'football']]};
}
async function catalogSnapshot(term=''):Promise<CatalogSnapshot>{
 const matchingArenas=term.trim()?await allPages<ArenaResponse>('buscarArenas',undefined,{termo:term.trim()}):undefined;
 const [{rows,failed},sportsResult]=await Promise.all([publicCourts(api,allPages,matchingArenas),loadPublicSports().then(items=>({items,failed:false})).catch(()=>({items:[],failed:true}))]);
 const venues=await Promise.all(rows.map(presentVenue));
 const sports=sportsResult.failed?[...new Set(venues.flatMap(v=>v.categories))].map(value=>({value,label:value})):sportsResult.items.map(s=>({value:category(s.nome),label:s.nome??'Modalidade',icone:s.icone}));
 const availabilityFailures=venues.filter(venue=>venue.availabilityUnavailable).length;
 return {venues,sports,notice:[failed?'Algumas arenas não puderam ser carregadas. A lista está incompleta.':null,
  availabilityFailures?`Não foi possível verificar os horários de ${availabilityFailures} ${availabilityFailures===1?'quadra':'quadras'}; elas não aparecem no filtro Hoje até uma nova consulta.`:null,
  sportsResult.failed?'Não foi possível carregar todas as modalidades.':null].filter(Boolean).join(' ')};
}
export const catalogService: CatalogService = {
 listWithStatus:catalogSnapshot,
 searchWithStatus:catalogSnapshot,
 async list(){return (await catalogSnapshot()).venues;},
 async getById(id){
  const arenaId=courtArenas.get(id);
  if(arenaId){
   const [arena,options]=await Promise.all([api.call<ArenaResponse>('arena_1',{params:{id:arenaId}}),api.call<QuadraGerenciadaResponse[]>('quadras_1',{params:{id:arenaId}})]);
   const court=groupCourtModalities(options).find(q=>q.id===id);return court?presentVenue({arena,court}):null;
  }
  const {rows,failed}=await publicCourts(api,allPages);for(const row of rows)courtArenas.set(row.court.id!,row.arena.id!);
  const row=rows.find(r=>r.court.id===id);if(!row&&failed)throw new Error('Não foi possível consultar todas as arenas. Tente novamente.');return row?presentVenue(row):null;
 },
};
export function clearIntegrationSession(){clearBookingIdentity();}
export const bookingService=paymentService;
export const workspaceFactory: WorkspaceServiceFactory = () => {
  const forms = new Map<string,BusinessService>();
  const listVenues = async () => Promise.all((await courts(true)).map(async ({arena,court}) => {const courtPhoto=(court as typeof court & {fotoUrl?:string}).fotoUrl;const arenaPhoto=(arena as typeof arena & {fotoUrl?:string}).fotoUrl;let photoUri:string|undefined;if(courtPhoto||arenaPhoto)try{photoUri=await api.catalogPhoto(courtPhoto?'court':'arena',courtPhoto?court.id!:arena.id!);}catch{photoUri=undefined;}return {id:court.id!,arenaId:arena.id!,arenaName:arena.nome??'',courtActive:court.ativa!==false,arenaActive:arena.ativa!==false,publicationStatus:arena.situacao??'',name:court.nome??'',address:arena.endereco??'',neighborhood:arena.bairro??'',city:arena.cidade??'',state:arena.estado,timeZone:arena.fusoHorario,latitude:String(arena.latitude??''),longitude:String(arena.longitude??''),sport:category(court.esporte),categories:court.modalidades?.map(s=>category(s.nome))??[category(court.esporte)],pricePerHour:court.precoHora??court.precoUnitario??0,unit:court.unidadeCobranca??'POR_HORA' as const,description:court.descricao??'',amenities:[court.iluminada?'Iluminação':'',court.coberta?'Coberta':''].filter(Boolean),imageKey:'football' as const,photoUri,submitted:true};}));
  return {listVenues,listBookings:ownerBookings,async dashboard(date){const bookings=(await ownerBookings()).filter(b=>b.date===date);return {date,venues:await listVenues(),bookings,metrics:metrics(bookings)};}, async cancelBooking(id,details){await cancelOwner(id,details);},
    form(id) {
      const key=id??'new';const previous=forms.get(key);if(previous)return previous;
      let value:BusinessVenue|undefined,arenaId:string|undefined,courtId=id;
      const service:BusinessService={async listSports(){return (await loadSports()).map(s=>({value:category(s.nome),label:s.nome??'Modalidade'}));},async get(){if(!value)value=id?(await listVenues()).find(v=>v.id===id):{name:'',address:'',neighborhood:'',city:'',state:'',latitude:'',longitude:'',sport:'',pricePerHour:0,description:'',amenities:[],imageKey:'football',submitted:false};if(!value)throw new Error('Espaço não encontrado.');return {...value};},async update(changes){value={...await this.get(),...changes};return {...value};},async submit(photos?:{arena?:FormData;court?:FormData}){const v=await this.get();
        if(courtId){const q=await api.call<QuadraGerenciadaResponse>('consultarQuadra',{params:{id:courtId}});const a=await api.call<ArenaResponse>('arena',{params:{id:q.arenaId!}});arenaId=a.id;
          const body={nome:a.nome,endereco:v.address,bairro:v.neighborhood,cidade:v.city,estado:v.state,latitude:Number(v.latitude),longitude:Number(v.longitude),fusoHorario:v.timeZone??a.fusoHorario,telefoneContato:a.telefoneContato,descricao:a.descricao};check('ArenaRequest',body);
          await api.call('atualizarArena',{params:{id:a.id!},body});await updateCourt(courtId,v.name,v.pricePerHour,{descricao:v.description,iluminada:v.amenities.includes('Iluminação'),coberta:v.amenities.includes('Coberta')});}
        else {
          const arenaBody={nome:v.name,endereco:v.address,bairro:v.neighborhood,cidade:v.city,estado:v.state,latitude:Number(v.latitude),longitude:Number(v.longitude),fusoHorario:v.timeZone??'America/Sao_Paulo'};
          if(!v.latitude?.trim()||!v.longitude?.trim())throw new Error('Localize e selecione o endereço antes de continuar.');check('ArenaRequest',arenaBody);
          const courtBody={nome:v.name,descricao:v.description,esporteIds:[await sportId(v.sport)],precoHora:v.pricePerHour,unidadeCobranca:'POR_HORA',iluminada:v.amenities.includes('Iluminação'),coberta:v.amenities.includes('Coberta')};check('QuadraRequest',courtBody);
          if(!arenaId)arenaId=(await api.call<ArenaResponse>('criarArena',{body:arenaBody})).id;
          courtId=(await api.call<QuadraGerenciadaResponse>('criarQuadra',{params:{id:arenaId!},body:courtBody})).id;
        }
        if(photos?.arena && arenaId) await api.call('catalogPhotoArenaUpload',{params:{arena:arenaId},body:photos.arena});
        if(photos?.court && courtId) await api.call('catalogPhotoCourtUpload',{params:{quadra:courtId},body:photos.court});
        value={...v,submitted:true};if(!id)forms.delete(key);return {...value};}};
      forms.set(key,service);return service;
    },
  };
};
