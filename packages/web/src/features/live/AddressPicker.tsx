import { useState } from 'react';
import { api } from './api';
import type { EnderecoGeocodificadoResponse } from './contracts';
import type { Row } from './useWorkspace';
export function AddressPicker({value,onChange,disabled}:{value:Row;onChange:(value:Row)=>void;disabled:boolean}) {
  const [results,setResults]=useState<{query:string;items:EnderecoGeocodificadoResponse[]}>({query:'',items:[]});
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  const query=[value.endereco,value.bairro,value.cidade,value.estado].filter(Boolean).join(', ');
  async function search(){if(!value.endereco||!value.cidade||!value.estado){setError('Preencha endereço, cidade e UF para localizar.');return;}setBusy(true);setError('');try{const items=await api.call<EnderecoGeocodificadoResponse[]>('buscar',{query:{endereco:query}});setResults({query,items});if(!items.length)setError('Endereço não encontrado. Confira os dados.');}catch(e){setError(e instanceof Error?e.message:'Não foi possível localizar.');}finally{setBusy(false);}}
  return <div className="address-options"><button type="button" className="button secondary" disabled={disabled||busy} onClick={()=>void search()}>{busy?'Localizando…':'Localizar endereço'}</button>
    {results.query===query&&results.items.map((item,index)=><button type="button" className="button secondary" key={index} disabled={disabled} onClick={()=>{onChange({...value,latitude:item.latitude,longitude:item.longitude,fusoHorario:item.fusoHorario??value.fusoHorario??'America/Sao_Paulo'});setResults({query:'',items:[]});setError('');}}>{item.enderecoFormatado}</button>)}
    {value.latitude!=null&&value.longitude!=null&&<p className="muted">✓ Endereço localizado. Ao alterar o endereço, localize novamente.</p>}{error&&<p className="alert error" role="alert">{error}</p>}
  </div>;
}
