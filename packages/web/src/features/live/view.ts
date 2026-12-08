import { label } from './validation.ts';
import type { Page,Row } from './useWorkspace';
export function links(page:Page,row:Row):Page[]{
 const id=String(row.id??row.arenaId??'');
 if(page.kind==='arenaDetails')return[{kind:'publicCourts',title:'Quadras da arena',id,arenaId:id},{kind:'ratings',title:'Avaliações da arena',id}];
 if(page.kind==='catalog')return[{kind:'publicCourts',title:String(row.nome),id,arenaId:id},{kind:'ratings',title:'Avaliações da arena',id}];
 if(page.kind==='arenas')return[{kind:'quadras',title:`Quadras · ${row.nome}`,id,arenaId:id},{kind:'arenaModalities',title:`Modalidades · ${row.nome}`,id,arenaId:id},{kind:'arenaBookings',title:`Reservas · ${row.nome}`,id,arenaId:id},{kind:'ratings',title:'Avaliações da arena',id}];
 if(page.kind==='publicCourts'||page.kind==='quadras'||page.kind==='search')return[{kind:'courtRatings',title:'Avaliações da quadra',id:String(row.quadraId??row.id)}];
 return [];
}
export function heading(r:Row){return String(r.nome??r.nomeArena??r.razaoSocial??r.nomeCompleto??r.nomeQuadra??r.perfil??r.status??r.estado??'Detalhes');}
export function detailEntries(row:Row):[string,string][]{
 const labels:Record<string,string>={nomeCompleto:'Nome completo',cpf:'CPF',criadoEm:'Criado em',atualizadoEm:'Atualizado em',perfil:'Perfil',ativa:'Ativa',situacao:'Situação',status:'Estado da reserva',inicio:'Início',fim:'Fim',precoTotal:'Total (R$)',precoUnitario:'Preço (R$)',preco:'Preço (R$)',precoHora:'Preço/hora (R$)',unidadeCobranca:'Cobrança',duracaoMinutos:'Duração (min)',duracaoSessaoMinutos:'Duração da sessão (min)',quantidadeAvaliacoes:'Avaliações',media:'Média',nota:'Nota',comentario:'Comentário',situacaoBeneficio:'Situação do benefício',orientacao:'Próximo passo',motivo:'Motivo',motivoValidacao:'Motivo da análise',nomeFantasia:'Nome fantasia',dataNascimento:'Nascimento',numeroDocumento:'Documento',situacaoRecebimento:'Recebimento',valorRecebido:'Valor recebido (R$)',percentualReembolso:'Reembolso (%)',valorReembolso:'Valor do reembolso (R$)',valorAPagar:'Total a pagar (R$)',precoIntegral:'Preço integral (R$)',percentual:'Benefício (%)',expiraEm:'Válido até',avisoPagamento:'Aviso de pagamento',aviso:'Aviso',ambiente:'Ambiente',permitido:'Permitido',decisao:'Decisão',prazoEscolha:'Prazo para escolher',nomeCliente:'Cliente',nomeQuadra:'Quadra',abrangencia:'Disponibilidade',esporte:'Modalidade principal'};
 const hidden=['id','usuarioId','versao','token','fotoUrl','urlPagamento','icone'];
 return Object.entries(row).filter(([k,v])=>v!==null&&v!==undefined&&v!==''&&!hidden.includes(k)&&!k.endsWith('Id')&&!k.endsWith('Ids')&&typeof v!=='object'&&!(k==='precoHora'&&v===row.precoUnitario)).map(([k,v])=>{
  const fieldLabel=k==='precoUnitario'&&row.unidadeCobranca==='POR_HORA'?'Preço por hora (R$)':k==='precoUnitario'&&row.unidadeCobranca==='POR_SESSAO'?'Preço por sessão (R$)':labels[k]??label(k);
  const display=k==='abrangencia'&&v==='GLOBAL'?'Todas as arenas':k==='abrangencia'&&v==='ARENA'?'Somente esta arena':k==='unidadeCobranca'&&v==='POR_HORA'?'Por hora':k==='unidadeCobranca'&&v==='POR_SESSAO'?'Por sessão':typeof v==='boolean'?(v?'Sim':'Não'):typeof v==='string'&&/^\d{4}-\d\d-\d\dT/.test(v)?new Date(v).toLocaleString('pt-BR'):String(v).replaceAll('_',' ');
  return [fieldLabel,display];
 });
}
