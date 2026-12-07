import { optionalData, pagedOperations, nextPageAvailable } from './resilientLoad';
import { allPages } from './pagination';
import {checkoutStorage} from '../booking/services/checkoutStorage';
import {operationOptions} from './operationOptions';
import { useEffect, useState } from 'react';
import { api } from './api';
import { LiveError } from './client';
import { routes, schemas, type PerfilResponse, type Schema } from './contracts';
import { validateForm, validateValue, type FieldError } from './validation';
export type Row=Record<string,unknown>;
export type Page={kind:string;title:string;id?:string;arenaId?:string;query?:Row};
export type Action={id:string;label:string;schema?:string;params?:Record<string,string>;initial?:Row|Row[];query?:boolean;destructive?:boolean;message?:string;after?:Page;key?:string;keyBody?:string};
export type Option={label:string;value:string|number};
const asRows=(v:unknown):Row[]=>Array.isArray(v)?v as Row[]:v&&typeof v==='object'?[v as Row]:[];
const rowId=(r:Row)=>String(r.id??r.usuarioId??r.reservaId??'');
export function useWorkspace(initialPage:Page={kind:'arenas',title:'Minhas arenas'},onSessionEnded?:()=>Promise<void>|void){
 const [profile,setProfile]=useState<PerfilResponse|null>(null);const [ready,setReady]=useState(false);const [page,setPage]=useState<Page>(initialPage);
 const [rows,setRows]=useState<Row[]>([]);const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [notice,setNotice]=useState('');const [revision,setRevision]=useState(0);
 const [action,setAction]=useState<Action|null>(null);const [fields,setFields]=useState<FieldError[]>([]);const [sports,setSports]=useState<Option[]>([]);const [courts,setCourts]=useState<Option[]>([]);const [courtUnits,setCourtUnits]=useState<Record<string,string>>({});const [benefits,setBenefits]=useState<Option[]>([]);
 const [hasNext,setHasNext]=useState<boolean|null>(false);
 const [photo,setPhoto]=useState('');const [result,setResult]=useState<Row|null>(null);
 const roles=profile?.papeis??[];const owner=roles.includes('PROPRIETARIO'),athlete=roles.includes('ATLETA'),admin=roles.includes('ADMINISTRADOR');
 const refresh=()=>setRevision(v=>v+1);
 useEffect(()=>{let active=true;api.session().then(p=>{if(active)setProfile(p);}).catch(e=>{if(active&&!(e instanceof LiveError&&e.status===401))setError(e instanceof Error?e.message:'Falha ao consultar sessão.');}).finally(()=>{if(active)setReady(true);});return()=>{active=false;};},[]);
 useEffect(()=>{let active=true;const arena=page.kind==='quadras'||page.kind==='arenaModalities'?page.id:undefined;const request=arena?allPages<Row>('listar',{arena}):page.kind==='perfil'&&athlete?allPages<Row>('listar_2'):api.call<Row[]>('esportes');Promise.resolve().then(()=>{if(active)setSports([]);});request.then(v=>{if(active)setSports(v.map(r=>({label:String(r.nome),value:Number(r.id)})));}).catch(e=>{if(active){setSports([]);if(arena)setError(e instanceof Error?e.message:'Não foi possível carregar as modalidades da arena.');}});return()=>{active=false;};},[page.kind,page.id,revision,athlete]);
 const load=async()=>{
  if(!profile)return [];const params={id:page.id??'',arena:page.id??'',quadra:page.id??'',checkout:page.id??'',reserva:page.id??''};
  switch(page.kind){
   case 'catalog':return api.call('arenas_1',{query:page.query});
   case 'arenaDetails':{const [arena,rep]=await Promise.all([api.call<Row>('arena_1',{params}),optionalData(()=>api.call<Row>('arena_2',{params:{arena:page.id!}}),{aviso:'Reputação indisponível. Use Atualizar para tentar novamente.'})]);return [{...arena,reputacao:rep}];}
   case 'search':return api.call('buscar_1',{query:page.query});
   case 'arenas':return (await api.call<Row[]>('arenas')).map(row=>({...row,orientacao:row.situacao==='REJEITADA'?'Revise os dados da arena e entre em contato com a administração para uma nova análise.':row.situacao==='EM_ANALISE'?'Aguarde a análise da administração antes da publicação.':undefined}));
   case 'quadras':return api.call('quadras',{params});
   case 'publicCourts':return api.call('quadras_1',{params});
   case 'reservas':return Promise.all((await api.call<Row[]>('minhas',{query:page.query})).map(async row=>row.status==='CANCELADA_PELO_PROPRIETARIO'?await api.call<Row>('consultar_2',{params:{reserva:String(row.id)}}).then(cancelamento=>({...row,cancelamento})).catch(()=>({...row,aviso:'Não foi possível consultar as opções deste cancelamento. Atualize para tentar novamente.'})):row));
   case 'arenaBookings':return Promise.all((await api.call<Row[]>('daArena',{params,query:page.query})).map(async row=>row.modalidadeReserva==='PRESENCIAL'?{...row,recebimento:await optionalData(()=>api.call<Row>('consultar_5',{params:{reserva:String(row.id)}}),{aviso:'Recebimento indisponível. Use Atualizar para tentar novamente.'})}:row));
   case 'adminOwners':return api.call('proprietarios',{query:page.query});
   case 'adminArenas':return api.call('arenas_2',{query:page.query});
   case 'adminModalities':return api.call('listar_1',{query:page.query});
   case 'arenaModalities':return api.call('listar',{params:{arena:page.id!},query:page.query});
   case 'beneficios':{const items=await api.call<Row[]>('beneficios',{query:page.query});const arenas=new Map<string,string>();await Promise.all([...new Set(items.map(r=>String(r.arenaId)))].map(async id=>{try{const arena=await api.call<Row>('arena_1',{params:{id}});arenas.set(id,String(arena.nome));}catch{arenas.set(id,'Arena indisponível');}}));return items.map(row=>({...row,nomeArena:arenas.get(String(row.arenaId)),situacaoBeneficio:row.reservaConsumidaId?'Utilizado':row.reservaRetidaId?'Em uso por um pagamento':Date.parse(String(row.expiraEm))<=Date.now()?'Expirado':'Disponível'}));}
   case 'availability':return api.call('disponibilidade',{params,query:page.query});
   case 'ratings':{const [rep,items]=await Promise.all([optionalData(()=>api.call<Row>('arena_2',{params}),{aviso:'Reputação indisponível. Use Atualizar para tentar novamente.'}),optionalData(()=>api.call<Row[]>('daArena_1',{params,query:page.query}),[{aviso:'Avaliações indisponíveis. Use Atualizar para tentar novamente.'}])]);return [{...rep,nome:'Reputação da arena'},...items];}
   case 'courtRatings':return api.call('daQuadra',{params,query:page.query});
   case 'checkout':return api.call('consultar_4',{params});
   case 'perfil':{
    const details:Row[]=[];if(athlete)details.push({...await api.call<Row>('consultarAtleta'),perfil:'ATLETA'});if(owner)details.push({...await api.call<Row>('consultarProprietario'),perfil:'PROPRIETARIO'});return details.map(row=>({...row,orientacao:row.situacao==='REJEITADO'||row.situacao==='REJEITADA'?'Confira o motivo da análise, corrija os dados do cadastro e entre em contato com a administração.':undefined}));
   }
   default:return [];
  }
 };
 useEffect(()=>{
  let active=true;
  const failed=(e:unknown)=>{if(active){setError(e instanceof Error?e.message:'Falha ao carregar.');if(e instanceof LiveError&&e.status===401)setProfile(null);}};
  void Promise.resolve().then(()=>{
   if(!active)return;setBusy(true);setError('');setRows([]);setHasNext(false);
   void load().then(data=>{if(active)setRows(asRows(data));}).catch(failed).finally(()=>{if(active)setBusy(false);});
   const operation=pagedOperations[page.kind];
   if(operation&&profile)void nextPageAvailable(()=>api.call(operation,{params:{id:page.id??'',arena:page.id??'',quadra:page.id??''},query:{...page.query,pagina:Number(page.query?.pagina??0)+1}})).then(next=>{if(active)setHasNext(next);}).catch(failed);
  });
  return()=>{active=false;};
 // Cada mudança de contexto cancela a atualização da consulta anterior.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[page,profile,revision]);
 const navigate=(next:Page)=>{setPage(next);setNotice('');setResult(null);setAction(null);};
 const open=(next:Action)=>{setAction(next);setFields([]);setError('');setResult(null);};
 const fail=(e:unknown)=>{setError(e instanceof Error?e.message:'Não foi possível concluir.');if(e instanceof LiveError){setFields(e.fields);if(e.status===401)setProfile(null);}};
 const prepare=async(next:Action,fetchId?:string)=>{
  setBusy(true);try{
   if(['remarcar','reembolsar'].includes(next.id)){const current=await api.call<Row>('consultar_2',{params:next.params});if(current.decisao!=='AGUARDANDO'||Date.parse(String(current.prazoEscolha))<=Date.now())throw new Error('O prazo de escolha terminou ou uma solução já foi escolhida. Atualize a lista.');}
   if(fetchId){const value=await api.call<Row|Row[]>(fetchId,{params:next.params});next.initial=value;}
   if(['NovaReservaOnlineRequest','RegistroPresencialRequest','RemarcacaoRequest'].includes(next.schema??'')){
    const arena=(!Array.isArray(next.initial)?next.initial?.arenaContext:undefined)??page.arenaId??page.id;if(arena){const q=await api.call<Row[]>(owner?'quadras':'quadras_1',{params:{id:String(arena)}});setCourts(q.map(r=>({label:String(r.nome),value:String(r.id)})));setCourtUnits(Object.fromEntries(q.map(r=>[String(r.id),String(r.unidadeCobranca??'POR_HORA')])));}
    if(athlete){const b=await api.call<Row[]>('beneficios');setBenefits(b.map(r=>({label:`${r.percentual}% · vence ${String(r.expiraEm).slice(0,10)}`,value:String(r.id)})));}
   }
   open(next);
  }catch(e){fail(e);}finally{setBusy(false);}
 };
 async function submit(value:unknown){
  if(!action||busy)return;setError('');setFields([]);
  if(action.schema==='BuscaQuadrasRequest'){const body={...(value as Row)};for(const k of ['endereco','cidade','estado','fusoHorario'])delete body[k];value=body;}
  if(value&&typeof value==='object'&&!Array.isArray(value)&&courtUnits[String((value as Row).quadraId)]==='POR_SESSAO'){value={...(value as Row)};delete (value as Row).quantidadeHoras;}
  if(action.schema==='ArenaRequest'&&(!Number.isFinite((value as Row).latitude)||!Number.isFinite((value as Row).longitude))){setError('Localize e selecione o endereço antes de salvar.');return;}
  const validation=action.schema?validateForm(action.schema,value):[];
  if(action.query&&!action.schema){const route=routes.find(r=>r.id===action.id);for(const p of route?.parameters??[])if(p.in==='query'){const v=(value as Row)[p.name];if(p.required&&(v===undefined||v===''))validation.push({campo:p.name,mensagem:'Campo obrigatório.'});else if(v!==undefined&&v!=='')validateValue(p.schema,v,p.name,validation);}}
  if(validation.length){setFields(validation);setError('Confira os campos destacados.');return;}
  setBusy(true);
  try{
   if(action.id==='login'){setProfile(await api.login(value));setAction(null);setNotice('Você entrou na sua conta.');return;}
   if(action.query&&action.after){navigate({...action.after,query:value as Row});return;}
   const keyBody=JSON.stringify(value);let key=action.keyBody===keyBody?action.key:undefined;if(['iniciar'].includes(action.id)&&!key){key=await api.operationKey();setAction({...action,key,keyBody});}
   if(['remarcar','reembolsar'].includes(action.id)){const current=await api.call<Row>('consultar_2',{params:action.params});if(current.decisao!=='AGUARDANDO'||Date.parse(String(current.prazoEscolha))<=Date.now())throw new Error('Esta escolha não está mais disponível. Atualize a lista.');}
   const actor=profile?.usuarioId;
   const data=await api.call(action.id,operationOptions(action.id,value,action.params,action.query,key));
   if(action.id==='remarcar'&&actor){const checkout=data as Row;const reservation=checkout.reserva as Row|undefined;if(checkout.id&&reservation?.id)try{await checkoutStorage.set(`juppi.booking.${actor}.checkout.${String(reservation.id)}`,String(checkout.id));}catch{setNotice('Reserva remarcada. Não foi possível salvar o acesso ao pagamento neste dispositivo. Consulte a equipe Juppi se precisar cancelar.');}}
   if(['desativarAtleta','desativarProprietario'].includes(action.id)){setProfile(null);setAction(null);setNotice('Perfil desativado. Entre novamente para acessar os perfis restantes.');await onSessionEnded?.();return;}
   if(action.id==='cadastrarAtleta'||action.id==='cadastrarProprietario'){setAction(null);setNotice('Conta criada. Entre com seu e-mail e senha.');return;}
   if(action.id==='iniciar'){setAction(null);navigate({kind:'checkout',title:'Seu pagamento',id:String((data as Row).id)});return;}
   if(['adicionarAtleta','adicionarProprietario','atualizarAtleta','atualizarProprietario'].includes(action.id))setProfile(await api.session());
   if(action.id==='buscar'){setResult({resultados:data});setAction(null);return;}
   if(['prever','preverCancelamento','consultar_2','consultar_3','consultar_5','arena_2','quadra','remarcar','reembolsar'].includes(action.id)){setResult(data as Row);setAction(null);refresh();return;}
   setAction(null);setNotice(action.id==='solicitar_1'?'Se a conta existir, as instruções serão enviadas quando o serviço de e-mail estiver configurado.':'Operação concluída.');refresh();
  }catch(e){fail(e);}finally{setBusy(false);}
 }
 const menu=[{kind:'catalog',title:'Explorar arenas'},...(owner?[{kind:'arenas',title:'Minhas arenas'}]:[]),...(athlete?[{kind:'reservas',title:'Minhas reservas'},{kind:'beneficios',title:'Benefícios'}]:[]),...(admin?[{kind:'adminOwners',title:'Aprovar proprietários'},{kind:'adminArenas',title:'Aprovar arenas'}]:[]),{kind:'perfil',title:'Minha conta'}];
 function actions(row:Row):Action[]{
  const id=rowId(row),params={id,reserva:id,checkout:id,arena:id,quadra:id};
  if(page.kind==='arenas')return [{id:'atualizarArena',label:'Editar arena',schema:'ArenaRequest',params,initial:row},{id:row.ativa?'pausarArena':'reativarArena',label:row.ativa?'Pausar':'Reativar',params},{id:'excluirArena',label:'Excluir arena',params,destructive:true,message:`Excluir a arena ${String(row.nome)}? Reservas e pendências existentes podem impedir a exclusão.`}];
  if(page.kind==='quadras')return [{id:'atualizarQuadra',label:'Editar quadra',schema:'QuadraRequest',params,initial:{...row,esporteIds:(row.modalidades as Row[]??[]).map(s=>s.id),...(row.unidadeCobranca==='POR_SESSAO'?{precoSessao:row.precoUnitario}:{} )}},{id:'definirHorarios',label:'Horários de funcionamento',schema:'Horarios',params},{id:row.ativa?'pausarQuadra':'reativarQuadra',label:row.ativa?'Pausar':'Reativar',params},{id:'excluirQuadra',label:'Excluir quadra',params,destructive:true,message:`Excluir a quadra ${String(row.nome)}? Confira se é o espaço correto. Reservas e pendências podem impedir a exclusão.`}];
  if(page.kind==='adminOwners')return [{id:'aprovarProprietario',label:'Aprovar',params},{id:'rejeitarProprietario',label:'Rejeitar',schema:'RejeicaoProprietarioRequest',params,destructive:true}];
  if(page.kind==='adminArenas')return [{id:'aprovarArena',label:'Aprovar publicação',params},{id:'rejeitarArena',label:'Rejeitar publicação',params,destructive:true}];
  if(page.kind==='perfil')return row.perfil==='ATLETA'?[{id:'interesses',label:'Editar modalidades',schema:'AtualizarInteressesRequest',initial:{...row,esporteIds:Array.isArray(row.interesses)?(row.interesses as Row[]).map(s=>s.id):row.esporteIds}},{id:'removerFoto',label:'Remover foto',destructive:true,query:true,initial:{versao:row.versao}},{id:'desativarAtleta',label:'Desativar perfil atleta',destructive:true,query:true,initial:{versao:row.versao},message:'Suas sessões serão encerradas. O histórico é preservado; reservas ou reembolsos pendentes podem impedir a desativação.'}]:[{id:'desativarProprietario',label:'Desativar perfil proprietário',destructive:true,query:true,initial:{versao:row.versao},message:'Arenas serão desativadas e suas sessões encerradas. O histórico será preservado; pendências podem impedir a operação.'}];
  if(page.kind==='arenaBookings')return [{id:'consultar_3',label:'Detalhes',params},...(row.status==='CONFIRMADA'&&Date.parse(String(row.fim))<=Date.now()?[{id:'concluir',label:'Concluir reserva',params},{id:'ausencia',label:'Registrar ausência',params,destructive:true}]:[]),...(row.status==='CONFIRMADA'?(row.modalidadeReserva==='PRESENCIAL'?[{id:'consultar_5',label:'Recebimento',params},{id:'receber_1',label:'Receber em dinheiro',params,schema:'RecebimentoDinheiroRequest',initial:{valor:row.precoTotal}},{id:'cancelar_2',label:'Cancelar reserva',params,schema:'CancelamentoPresencialRequest',destructive:true}]:[{id:'cancelar_1',label:'Cancelar e oferecer solução',params,schema:'CancelamentoArenaRequest',destructive:true}]):[])];
  if(page.kind==='reservas'){const cancellation=row.cancelamento as Row|undefined;const canChoose=cancellation?.decisao==='AGUARDANDO'&&Date.parse(String(cancellation.prazoEscolha))>Date.now();return [{id:'consultar_3',label:'Detalhes',params},...(row.status==='CONCLUIDA'?[{id:'registrar_1',label:'Avaliar',schema:'NovaAvaliacaoRequest',initial:{reservaId:id}}]:[]),...(row.status==='CANCELADA_PELO_PROPRIETARIO'?[{id:'consultar_2',label:'Consultar cancelamento',params},...(canChoose?[{id:'reembolsar',label:'Solicitar reembolso',params,destructive:true,message:'Confirme sua escolha. O processamento do estorno pode ocorrer após a solicitação.'},{id:'remarcar',label:'Remarcar',params,schema:'RemarcacaoRequest',initial:{arenaContext:row.arenaId,reservaContext:id}}]:[])]:[])];}
  if(page.kind==='checkout')return [{id:'sincronizar',label:'Atualizar pagamento',params},{id:'preverCancelamento',label:'Consultar reembolso',params},{id:'cancelar',label:'Cancelar pagamento/reserva',schema:'CancelarReservaOnlineRequest',params,destructive:true}];
  return [];
 }
 function topActions():Action[]{
   if(page.kind==='arenaModalities')return[{id:'disponibilizar',label:'Adicionar modalidade à arena',schema:'ModalidadeRequest',params:{arena:page.id!}}];
  if(page.kind==='arenas')return[{id:'criarArena',label:'Cadastrar arena',schema:'ArenaRequest',initial:{fusoHorario:'America/Sao_Paulo'}}];
   if(page.kind==='quadras')return[{id:'criarQuadra',label:'Cadastrar quadra',schema:'QuadraRequest',params:{id:page.id!},initial:{unidadeCobranca:'POR_HORA',esporteIds:[],coberta:false,iluminada:false}},{id:'disponibilizar',label:'Adicionar modalidade',schema:'ModalidadeRequest',params:{arena:page.id!}},{id:'atualizar',label:'Configurar antecedência',schema:'ConfiguracaoReservasRequest',params:{arena:page.id!}}];
  if(page.kind==='arenaBookings')return[{id:'registrar',label:'Registrar reserva presencial',schema:'RegistroPresencialRequest',params:{arena:page.id!},initial:{modoInicio:'AGENDADO',quantidadeHoras:1}}];
  if(page.kind==='perfil')return[...(!athlete?[{id:'adicionarAtleta',label:'Adicionar perfil atleta',schema:'AdicionarAtletaRequest'}]:[]),...(!owner?[{id:'adicionarProprietario',label:'Adicionar perfil proprietário',schema:'AdicionarProprietarioRequest',initial:{tipoDocumento:'CNPJ'}}]:[])];
  if(page.kind==='catalog')return[{id:'arenas_1',label:'Filtrar arenas',query:true,after:{kind:'catalog',title:'Explorar arenas'}},{id:'buscar_1',label:'Buscar quadras disponíveis',schema:'BuscaQuadrasRequest',query:true,after:{kind:'search',title:'Quadras disponíveis'}}];
  return [];
 }
 const chooseAction=(a:Action)=>{const route=routes.find(r=>r.id===a.id);if(route?.method==='GET'&&!a.query){setBusy(true);setError('');api.call<Row>(a.id,{params:a.params}).then(setResult).catch(fail).finally(()=>setBusy(false));return;}void prepare(a,a.id==='definirHorarios'?'horarios':a.id==='atualizar'?'consultar':undefined);};
 const schemaFor=(a:Action):Schema=>a.schema==='Horarios'?{type:'array',items:{$ref:'#/components/schemas/HorarioRequest'}}:a.schema==='AdicionarProprietarioRequest'?{...schemas.AdicionarProprietarioRequest,properties:{...schemas.AdicionarProprietarioRequest.properties,tipoDocumento:{type:'string',enum:['CNPJ']}}}:a.schema==='BuscaQuadrasRequest'?{...schemas.BuscaQuadrasRequest,properties:{...schemas.BuscaQuadrasRequest.properties,endereco:{type:'string',maxLength:500},cidade:{type:'string',maxLength:100},estado:{type:'string',maxLength:2}}}:a.schema?schemas[a.schema]:{type:'object',properties:Object.fromEntries((routes.find(r=>r.id===a.id)?.parameters??[]).filter(p=>p.in==='query').map(p=>[p.name,p.schema])),required:(routes.find(r=>r.id===a.id)?.parameters??[]).filter(p=>p.in==='query'&&p.required).map(p=>p.name)};
 return {profile,ready,page,rows,hasNext,busy,error,notice,action,fields,menu,owner,athlete,admin,sports,courts,courtUnits,benefits,photo,result,navigate,open,prepare,submit,chooseAction,schemaFor,actions,topActions,refresh,setAction,
  login:()=>open({id:'login',label:'Entrar',schema:'LoginRequest'}),
  register:(owner:boolean)=>open({id:owner?'cadastrarProprietario':'cadastrarAtleta',label:owner?'Criar conta de proprietário':'Criar conta de atleta',schema:owner?'CadastroProprietarioRequest':'CadastroAtletaRequest'}),
  async logout(){setBusy(true);try{await api.logout();setProfile(null);setRows([]);setAction(null);}catch(e){fail(e);}finally{setBusy(false);}},
  async showPhoto(){try{setPhoto(await api.photo());}catch(e){fail(e);}},
  async uploadPhoto(body:FormData){setBusy(true);try{const current=await api.call<Row>('consultarAtleta');await api.call('foto_1',{body,query:{versao:current.versao}});setNotice('Foto atualizada.');setPhoto('');refresh();}catch(e){fail(e);}finally{setBusy(false);}}
 };
}
