import type { Schema } from './contracts';
import { resolveSchema } from './validation.ts';
export function initialValues(schema:Schema,value:unknown):unknown{
 const s=resolveSchema(schema);
 if(s.type==='array')return Array.isArray(value)?value.map(v=>initialValues(s.items??{},v)):[];
 if(s.type==='object'){const v=(value??{}) as Record<string,unknown>;return Object.fromEntries(Object.entries(s.properties??{}).map(([k,p])=>[k,initialValues(p,v[k])]).filter(([,v])=>v!==undefined&&v!==null));}
 if(value!==undefined&&value!==null)return value;
 return s.type==='boolean'?false:s.default;
}
export function normalizeForm(schema:Schema,value:unknown):unknown{
 const s=resolveSchema(schema);
 if(s.type==='array')return Array.isArray(value)?value.map(v=>normalizeForm(s.items??{},v)):[];
 if(s.type==='object'){
  const v=value as Record<string,unknown>;const out:Record<string,unknown>={};
  for(const [k,p]of Object.entries(s.properties??{})){if(v?.[k]===undefined||v[k]==='')continue;out[k]=normalizeForm(p,v[k]);}
  if(out.esporteIds!==undefined)delete out.esporteId;
  if(out.unidadeCobranca==='POR_HORA'){delete out.precoSessao;delete out.duracaoSessaoMinutos;}else if(out.unidadeCobranca==='POR_SESSAO')delete out.precoHora;
  if(out.modoInicio==='IMEDIATO')delete out.inicio;
  if(typeof out.email==='string')out.email=out.email.trim().toLowerCase();
  if(typeof out.estado==='string')out.estado=out.estado.toUpperCase();
  for(const field of ['telefone','telefoneContato'])if(typeof out[field]==='string')out[field]=String(out[field]).replace(/\D/g,'');
  return out;
 }
 if(s.type==='integer'||s.type==='number')return typeof value==='string'?Number(value.replace(',','.')):value;
 if(s.format==='date-time'&&typeof value==='string'&&!/(Z|[+-]\d{2}:\d{2})$/.test(value)&&Number.isFinite(Date.parse(value)))return new Date(value).toISOString();
 return value;
}
export function visibleField(key:string,record:Record<string,unknown>){return !['versao','reservaId','latitude','longitude','fusoHorario'].includes(key)&&!(key==='precoSessao'&&record.unidadeCobranca!=='POR_SESSAO')&&!(key==='duracaoSessaoMinutos'&&record.unidadeCobranca!=='POR_SESSAO')&&!(key==='precoHora'&&record.unidadeCobranca==='POR_SESSAO')&&!(key==='esporteId'&&'esporteIds'in record)&&!(key==='inicio'&&record.modoInicio==='IMEDIATO');}
export const enumLabels:Record<string,string>={POR_HORA:'Por hora',POR_SESSAO:'Por sessão',PIX:'Pix',CARTAO_CREDITO:'Cartão de crédito',AGENDADO:'Agendado',IMEDIATO:'Começar agora',ATLETA:'Atleta',PROPRIETARIO:'Proprietário',ADMINISTRADOR:'Administrador'};
