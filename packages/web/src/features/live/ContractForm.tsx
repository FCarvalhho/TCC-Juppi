import { AddressPicker } from './AddressPicker';
import { useState } from 'react';
import type { Schema } from './contracts';
import { resolveSchema,label,type FieldError } from './validation';
import { initialValues,normalizeForm,visibleField,enumLabels } from './form';
import type { Option,Row } from './useWorkspace';
type Props={schema:Schema;initial?:unknown;fields:FieldError[];options:Record<string,Option[]>;courtUnits?:Record<string,string>;busy:boolean;onSubmit:(v:unknown)=>void;submitLabel:string};
export function ContractForm({schema,initial,fields,options,courtUnits={},busy,onSubmit,submitLabel}:Props){
 const [value,setValue]=useState(()=>initialValues(schema,initial));const [confirmation,setConfirmation]=useState('');const [localError,setLocalError]=useState('');
 const password=resolveSchema(schema).properties?.senha;const confirm=!!password?.minLength&&password.minLength>=12;
 return <form noValidate onSubmit={e=>{e.preventDefault();const data=normalizeForm(schema,value);if(confirm&&(data as Row).senha&&(data as Row).senha!==confirmation){setLocalError('As senhas não coincidem.');return;}setLocalError('');onSubmit(data);}}>
  <Fields schema={schema} value={value} update={setValue} path="" fields={fields} options={options} disabled={busy} courtUnits={courtUnits}/>
  {resolveSchema(schema).properties?.endereco&&resolveSchema(schema).properties?.latitude&&<AddressPicker value={value as Row} onChange={setValue} disabled={busy}/>}
  {confirm&&<label>Confirmar senha<input type="password" value={confirmation} autoComplete="new-password" onChange={e=>setConfirmation(e.target.value)} disabled={busy}/></label>}
  {localError&&<p className="alert error" role="alert">{localError}</p>}
  <button className="button primary" disabled={busy} type="submit">{busy?'Salvando…':submitLabel}</button>
 </form>;
}
function Fields({schema,value,update,path,fields,options,disabled,courtUnits}: {schema:Schema;value:unknown;update:(v:unknown)=>void;path:string;fields:FieldError[];options:Record<string,Option[]>;disabled:boolean;courtUnits?:Record<string,string>}){
 const s=resolveSchema(schema);
 if(s.type==='object'){const obj=(value??{}) as Row;return <div className="live-fields">{Object.entries(s.properties??{}).filter(([k])=>visibleField(k,obj)&&!(k==='quantidadeHoras'&&courtUnits?.[String(obj.quadraId)]==='POR_SESSAO')).map(([k,p])=><div key={k}><Fields schema={p} value={obj[k]} path={path?path+'.'+k:k} fields={fields} options={options} disabled={disabled} update={v=>update({...obj,[k]:v,...(['endereco','bairro','cidade','estado'].includes(k)?{latitude:undefined,longitude:undefined}:{})})}/></div>)}</div>;}
 const key=path.split('.').at(-1)??path;const errs=fields.filter(e=>e.campo===path);
 if(s.type==='array'){
  const list=Array.isArray(value)?value:[];
  if(options[key])return <fieldset disabled={disabled}><legend>{label(key)}</legend>{options[key].map(o=><label className="live-check" key={o.value}><input type="checkbox" checked={list.includes(o.value)} onChange={e=>update(e.target.checked?[...list,o.value]:list.filter(x=>x!==o.value))}/>{o.label}</label>)}{errs.map((e,i)=><p className="alert error" key={i}>{e.mensagem}</p>)}</fieldset>;
  return <fieldset disabled={disabled}><legend>Horários de funcionamento</legend>{list.map((v,i)=><div className="live-interval" key={i}><Fields schema={s.items??{}} value={v} update={next=>update(list.map((old,n)=>i===n?next:old))} path={`[${i}]`} fields={fields} options={options} disabled={disabled}/><button type="button" className="text-button danger" onClick={()=>update(list.filter((_,n)=>n!==i))}>Remover intervalo</button></div>)}<button type="button" className="button secondary" onClick={()=>update([...list,{diaDaSemana:1,horaInicio:'08:00',horaFim:'22:00'}])}>Adicionar intervalo</button><p className="muted">Até 28 intervalos, sem sobreposição. Dia 0 é domingo.</p></fieldset>;
 }
 const picks=options[key]??s.enum?.map(v=>({label:enumLabels[v]??v,value:v}));
 const type=key==='senha'?'password':s.format==='date'?'date':s.format==='date-time'?'datetime-local':s.format==='email'?'email':key==='horaInicio'||key==='horaFim'?'time':s.type==='number'||s.type==='integer'?'number':'text';
 let text=value===undefined||value===null?'':String(value);if(type==='datetime-local'&&text&&Number.isFinite(Date.parse(text))){const d=new Date(text);text=new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);}
 return <label>{label(key)}{s.type==='boolean'?<input type="checkbox" checked={!!value} onChange={e=>update(e.target.checked)} disabled={disabled}/>:picks?<select value={text} disabled={disabled} onChange={e=>update(picks.find(p=>String(p.value)===e.target.value)?.value??'')}><option value="">Selecione</option>{picks.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>:<input type={type} value={text} disabled={disabled||key==='reservaId'} maxLength={s.maxLength} min={s.minimum} max={s.maximum} step={s.type==='integer'?1:s.type==='number'?'any':undefined} autoComplete={key==='senha'?'current-password':undefined} aria-invalid={!!errs.length} onChange={e=>update(e.target.value)} onInput={e=>{if(type==='date'||type==='datetime-local'||type==='time')update(e.currentTarget.value);}}/>} {key==='senha'&&s.minLength===12&&<small className="muted">De 12 a 128 caracteres.</small>}{key==='dataNascimento'&&<small className="muted">Cadastro para maiores de 18 anos.</small>}{errs.map((e,i)=><small role="alert" className="live-error" key={i}>{e.mensagem}</small>)}</label>;
}
