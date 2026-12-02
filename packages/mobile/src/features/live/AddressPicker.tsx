import { useState } from 'react';
import { Text, View } from 'react-native';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAppTheme } from '../../theme/AppThemeProvider';
import { api } from './api';
import type { EnderecoGeocodificadoResponse } from './contracts';
import type { Row } from './useWorkspace';
export function AddressPicker({value,onChange,disabled}:{value:Row;onChange:(value:Row)=>void;disabled:boolean}) {
  const {colors}=useAppTheme();
  const [results,setResults]=useState<{query:string;items:EnderecoGeocodificadoResponse[]}>({query:'',items:[]});
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  const query=[value.endereco,value.bairro,value.cidade,value.estado].filter(Boolean).join(', ');
  async function search(){if(!value.endereco||!value.cidade||!value.estado){setError('Preencha endereço, cidade e UF para localizar.');return;}setBusy(true);setError('');try{const items=await api.call<EnderecoGeocodificadoResponse[]>('buscar',{query:{endereco:query}});setResults({query,items});if(!items.length)setError('Endereço não encontrado. Confira os dados.');}catch(e){setError(e instanceof Error?e.message:'Não foi possível localizar.');}finally{setBusy(false);}}
  return <View style={{gap:12}}><PrimaryButton secondary label="Localizar endereço" disabled={disabled} loading={busy} onPress={()=>void search()}/>
    {results.query===query&&results.items.map((item,index)=><PrimaryButton secondary key={index} label={item.enderecoFormatado??'Selecionar endereço'} disabled={disabled} onPress={()=>{onChange({...value,latitude:item.latitude,longitude:item.longitude,fusoHorario:item.fusoHorario??value.fusoHorario??'America/Sao_Paulo'});setResults({query:'',items:[]});setError('');}}/>)}
    {value.latitude!=null&&value.longitude!=null&&<Text style={{color:colors.success}}>✓ Endereço localizado. Se mudar os dados, localize novamente.</Text>}{!!error&&<Text accessibilityRole="alert" style={{color:colors.error}}>{error}</Text>}
  </View>;
}
