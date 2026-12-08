import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useAppTheme } from '../../theme/AppThemeProvider';
import { LocationPickerMap, type LocationPoint } from '../business/components/LocationPickerMap';
import { api } from './api';
import type { EnderecoGeocodificadoResponse } from './contracts';
import type { Row } from './useWorkspace';

type Mode = 'address' | 'cep' | 'map';
export function AddressPicker({value,onChange,disabled}:{value:Row;onChange:(value:Row)=>void;disabled:boolean}) {
  const { colors } = useAppTheme();
  const [mode,setMode]=useState<Mode>('address');
  const [cep,setCep]=useState('');
  const [results,setResults]=useState<{source:string;items:EnderecoGeocodificadoResponse[]}>({source:'',items:[]});
  const [pending,setPending]=useState<(LocationPoint & {fusoHorario?:string})|null>(null);
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  const address=[value.endereco,value.bairro,value.cidade,value.estado].filter(Boolean).join(', ');
  const source=`${mode}|${mode==='cep'?cep:address}`;
  const items=results.source===source?results.items:[];
  const confirmed=Number.isFinite(Number(value.latitude))&&Number.isFinite(Number(value.longitude))&&value.latitude!=null&&value.longitude!=null
    ? {latitude:Number(value.latitude),longitude:Number(value.longitude)} : undefined;
  async function search(){
    if(mode==='address'&&(!value.endereco||!value.cidade||!value.estado)){setError('Preencha endereço, cidade e UF para localizar.');return;}
    if(mode==='cep'&&cep.replace(/\D/g,'').length!==8){setError('Informe um CEP com 8 dígitos.');return;}
    setBusy(true);setError('');setPending(null);
    try{const found=await api.call<EnderecoGeocodificadoResponse[]>('buscar',{query:{endereco:mode==='cep'?`${cep}, Brasil`:address}});setResults({source,items:found.filter(item=>Number.isFinite(item.latitude)&&Number.isFinite(item.longitude))});if(!found.length)setError('Nenhuma localização encontrada. Confira os dados ou marque no mapa.');}
    catch(cause){setError(cause instanceof Error?cause.message:'Não foi possível localizar.');}
    finally{setBusy(false);}
  }
  function choose(point:LocationPoint & {fusoHorario?:string}) {setPending(point);setError('');onChange({...value,latitude:undefined,longitude:undefined});}
  return <View style={{gap:12}}>
    <Text style={{color:colors.text,fontWeight:'800'}}>Localização da arena</Text>
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{([['address','Por endereço'],['cep','Por CEP'],['map','Marcar no mapa']] as const).map(([key,label])=><Pressable key={key} accessibilityRole="button" accessibilityState={{selected:mode===key}} disabled={disabled} onPress={()=>{setMode(key);setPending(null);setError('');}} style={{padding:12,borderRadius:12,borderWidth:1,borderColor:mode===key?colors.primary:colors.border,backgroundColor:colors.surface}}><Text style={{color:colors.text,fontWeight:'700'}}>{label}</Text></Pressable>)}</View>
    {mode==='cep'&&<TextInput accessibilityLabel="CEP" keyboardType="number-pad" placeholder="00000-000" placeholderTextColor={colors.textMuted} maxLength={9} value={cep} onChangeText={text=>{const digits=text.replace(/\D/g,'').slice(0,8);setCep(digits.replace(/^(\d{5})(\d)/,'$1-$2'));setPending(null);}} style={{color:colors.text,backgroundColor:colors.surface,borderColor:colors.border,borderWidth:1,borderRadius:12,padding:12,minHeight:48}}/>}
    {mode!=='map'&&<PrimaryButton secondary label={mode==='cep'?'Buscar pelo CEP':'Buscar pelo endereço'} disabled={disabled} loading={busy} onPress={()=>void search()}/>}
    {items.map((item,index)=><PrimaryButton secondary key={`${item.latitude}-${item.longitude}-${index}`} label={`${index+1}. ${item.enderecoFormatado??'Endereço encontrado'}`} disabled={disabled} onPress={()=>choose({latitude:item.latitude!,longitude:item.longitude!,fusoHorario:item.fusoHorario})}/>)}
    <Text style={{color:colors.textMuted}}>{mode==='map'?'Toque no mapa ou arraste o marcador para escolher o ponto.':'Escolha um resultado ou ajuste o marcador no mapa.'}</Text>
    <LocationPickerMap choices={items.map(item=>({latitude:item.latitude!,longitude:item.longitude!}))} selected={pending??(items.length?undefined:confirmed)} onChoose={choose}/>
    {!!pending&&<PrimaryButton label="Confirmar localização" disabled={disabled} onPress={()=>{onChange({...value,latitude:pending.latitude,longitude:pending.longitude,fusoHorario:pending.fusoHorario??value.fusoHorario??'America/Sao_Paulo'});setPending(null);}}/>}
    {!!confirmed&&!pending&&<Text style={{color:colors.success}}>✓ Localização confirmada. Ao alterar o endereço, confirme novamente.</Text>}
    {!!error&&<Text accessibilityRole="alert" style={{color:colors.error}}>{error}</Text>}
  </View>;
}
