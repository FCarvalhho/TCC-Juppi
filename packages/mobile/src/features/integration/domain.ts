import { allPages } from '../live/pagination';
import { reservationTime } from '../booking/lib/reservationTime';
import { CATEGORY_LABELS, type SportIcon } from '../catalog/types/catalog';
import { api } from '../live/api';
import { validateForm } from '../live/validation';
import type { ArenaResponse, QuadraGerenciadaResponse, ReservaResponse, PerfilResponse, DisponibilidadeResponse, EsporteResponse, ModalidadeResponse } from '../live/contracts';

export type Category = string;
export function category(name = 'Modalidade não informada'): Category {const key=/beach/i.test(name)?'beach-tennis':/^v[oô]lei$/i.test(name)?'volei':/^futebol$/i.test(name)?'futebol':name;CATEGORY_LABELS[key]??=name;return key;}
export function account(profile: PerfilResponse) {
  return { id: profile.usuarioId ?? '', email: profile.email ?? '', name: profile.nomeAtleta ?? profile.razaoSocial ?? profile.email ?? 'Minha conta', role: profile.papeis?.includes('ADMINISTRADOR') ? 'admin' as const : profile.papeis?.includes('PROPRIETARIO') ? 'owner' as const : 'athlete' as const };
}
export function check(name: string, body: unknown) {
  const errors = validateForm(name, body);
  if (errors.length) throw new Error(errors.map(e => e.mensagem).join('\n'));
}
export const ownedArenas = () => api.call<ArenaResponse[]>('arenas');
export async function courts(managed = false) {
  const arenas = managed ? await api.call<ArenaResponse[]>('arenas') : await allPages<ArenaResponse>('arenas_1');
  return (await Promise.all(arenas.map(async arena => {
    const quadras = await api.call<QuadraGerenciadaResponse[]>(managed ? 'quadras' : 'quadras_1', { params: { id: arena.id! } });
    return quadras.map(court => ({ arena, court }));
  }))).flat();
}
export function venue({ arena, court }: { arena: ArenaResponse; court: QuadraGerenciadaResponse }) {
  const photo = court as QuadraGerenciadaResponse & {fotoUrl?: string | null};
  const arenaPhoto = arena as ArenaResponse & {fotoUrl?: string | null};
  return { id: court.id!, arenaId: arena.id!, timeZone:arena.fusoHorario, name: `${arena.nome} · ${court.nome}`, courtName:court.nome, neighborhood: arena.bairro ?? '', city: arena.cidade ?? '', latitude: arena.latitude ?? 0, longitude: arena.longitude ?? 0,
    photoUrl: photo.fotoUrl || arenaPhoto.fotoUrl || null,
    categories: court.modalidades?.map(s => category(s.nome)) ?? [category(court.esporte)], pricePerHour: court.precoHora ?? court.precoUnitario ?? 0, unit:court.unidadeCobranca??'POR_HORA',sessionMinutes:court.duracaoSessaoMinutos, rating: 0, reviewCount: 0, availableToday: false,
    amenities: [court.coberta ? 'Coberta' : '', court.iluminada ? 'Iluminação' : ''].filter(Boolean), status: court.ativa === false ? 'inactive' as const : 'active' as const };
}
const arenaZones = new Map<string, Promise<string | undefined>>();
export async function bookingInArena(r: ReservaResponse, knownTimeZone?: string) {
  if (knownTimeZone) return booking(r, knownTimeZone);
  if (!r.arenaId) return booking(r);
  let zone = arenaZones.get(r.arenaId);
  if (!zone) {
    zone = api.call<ArenaResponse>('arena_1', { params: { id: r.arenaId } })
      .then(arena => arena.fusoHorario).catch(() => { arenaZones.delete(r.arenaId!); return undefined; });
    arenaZones.set(r.arenaId, zone);
  }
  return booking(r, await zone);
}
export function booking(r: ReservaResponse, timeZone?: string) {
  const start = r.inicio ?? ''; const end = r.fim ?? start;
  const local = reservationTime(start, timeZone);
  return { id: r.id!, venueId: r.quadraId!, venueName: `${r.nomeArena ?? ''} · ${r.nomeQuadra ?? ''}`, neighborhood: '', sport: sportNames.get(r.esporteId??0)??'Modalidade não informada', date: local.date, time: local.time, durationHours: (Date.parse(end) - Date.parse(start)) / 3600000,
    pricePerHour: r.condicoes?.precoUnitario ?? 0, total: r.precoTotal ?? 0, status: r.status === 'CONFIRMADA' ? 'confirmed' as const : r.status?.startsWith('CANCELADA') ? 'cancelled' as const : r.status==='CONCLUIDA'?'completed' as const:r.status==='EXPIRADA'?'expired' as const:r.status==='AUSENCIA'?'absent' as const:r.status==='REJEITADA'?'rejected' as const:'pending' as const,
    statusLabel: r.status?.replaceAll('_', ' ') ?? 'PENDENTE', paymentMethod: 'unknown' as const, contactName: r.modalidadeReserva==='PRESENCIAL'?'Cliente presencial':'Atleta', contactEmail: '', modality: r.modalidadeReserva, startsAt: start };
}
export async function ownerBookings() {
  await loadSports();
  const arenas=await ownedArenas();
  const modalityResults=await Promise.allSettled(arenas.map(a=>allPages<ModalidadeResponse>('listar',{arena:a.id!})));
  for(const result of modalityResults)if(result.status==='fulfilled')for(const sport of result.value)if(sport.id)sportNames.set(sport.id,category(sport.nome));
  const rows=(await Promise.all(arenas.map(a => allPages<ReservaResponse>('daArena', { id: a.id! })))).flat();return Promise.all(rows.map(async r=>{const item={...await bookingInArena(r,arenas.find(arena=>arena.id===r.arenaId)?.fusoHorario),receiptStatus:undefined as string|undefined,receivedAmount:undefined as number|undefined};if(r.modalidadeReserva!=='PRESENCIAL')return item;try{const receipt=await api.call<{situacaoRecebimento?:string;valorRecebido?:number;nomeCliente?:string}>('consultar_5',{params:{reserva:r.id!}});return {...item,contactName:receipt.nomeCliente??item.contactName,receiptStatus:receipt.situacaoRecebimento?.replaceAll('_',' '),receivedAmount:receipt.valorRecebido};}catch{return {...item,receiptStatus:'Não foi possível consultar o recebimento'};}}));
}
export async function cancelOwner(id: string, details: { motivo: string; percentualBeneficio?: number; validadeSemanas?: number }) {
  const r = await api.call<ReservaResponse>('consultar_3', { params: { id } });
  await api.call(r.modalidadeReserva === 'PRESENCIAL' ? 'cancelar_2' : 'cancelar_1', { params: { reserva: id }, body: r.modalidadeReserva === 'PRESENCIAL' ? { motivo: details.motivo } : details });
  return bookingInArena(await api.call<ReservaResponse>('consultar_3', { params: { id } }));
}
export function metrics(items: ReturnType<typeof booking>[]) {
  const confirmed = items.filter(b => b.status === 'confirmed');
  return { confirmed: confirmed.length, cancelled: items.filter(b => b.status === 'cancelled').length, reservedHours: confirmed.reduce((s,b) => s+b.durationHours,0), bookedValue: confirmed.reduce((s,b) => s+b.total,0) };
}
export async function updateCourt(id: string, name: string, price: number, extras: Record<string,unknown> = {}) {
  const q = await api.call<QuadraGerenciadaResponse>('consultarQuadra', { params: { id } });
  const body = { ...extras, nome: name, descricao: extras.descricao ?? q.descricao, tipoPiso: q.tipoPiso, coberta: extras.coberta ?? q.coberta, iluminada: extras.iluminada ?? q.iluminada, esporteIds: q.modalidades?.map(s => s.id) ?? [q.esporteId], unidadeCobranca: q.unidadeCobranca ?? 'POR_HORA', ...(q.unidadeCobranca === 'POR_SESSAO' ? { precoSessao: price, duracaoSessaoMinutos: q.duracaoSessaoMinutos } : { precoHora: price }) };
  check('QuadraRequest', body);
  await api.call('atualizarQuadra', { params: { id }, body });
}
const sportNames=new Map<number,string>();
export async function loadSports(){const sports=await api.call<EsporteResponse[]>('esportes');for(const sport of sports)if(sport.id)sportNames.set(sport.id,category(sport.nome));return sports;}
export async function loadPublicSports(){const sports=await allPages<ModalidadeResponse & {icone?:SportIcon}>('listar_2');for(const sport of sports)if(sport.id)sportNames.set(sport.id,category(sport.nome));return sports;}
export async function sportId(sport: Category) {
  const sports = await loadPublicSports();
  const found = sports.find(s => category(s.nome) === sport);
  if (!found?.id) throw new Error('Modalidade não disponível no catálogo.');
  return found.id;
}
const available = new Map<string, DisponibilidadeResponse[]>();
export async function slots(id: string, date: string, hours: number) {
  const rows = await api.call<DisponibilidadeResponse[]>('disponibilidade', { params: { id }, query: { data: date } });
  available.set(`${id}:${date}:${hours}`, rows);
  return rows.filter(r => { if(r.unidadeCobranca==='POR_SESSAO')return true; const start=Date.parse(r.inicio!);return Array.from({length:hours},(_,i)=>start+i*3600000).every(t=>rows.some(v=>Date.parse(v.inicio!)===t)); }).map(r => r.inicio!.slice(11,16));
}
export async function selectedStart(id: string, date: string, hours: number, time: string) {
  const key = `${id}:${date}:${hours}`;
  if (!available.has(key)) await slots(id,date,hours);
  const row = available.get(key)?.find(r => r.inicio?.slice(11,16) === time);
  if (!(await slots(id,date,hours)).includes(time) || !row?.inicio) throw new Error('O horário não está mais disponível. Selecione novamente.');
  return row.inicio;
}
