import {DateField} from '../../components/DateField';
import {DateTimeField} from '../../components/DateTimeField';
import { AddressPicker } from './AddressPicker';
import { useEffect, useState } from 'react';
import { StyleSheet,Text,TextInput,View,Switch,Pressable } from 'react-native';
import { useAppTheme } from '../../theme/AppThemeProvider';
import { PrimaryButton } from '../../components/PrimaryButton';
import { maskCnpj, maskPhone } from '../../lib/registrationMasks';
import type { Schema } from './contracts';
import { resolveSchema,label,type FieldError } from './validation';
import { initialValues,normalizeForm,visibleField,enumLabels } from './form';
import type { Option,Row } from './useWorkspace';
type Props={schema:Schema;initial?:unknown;fields:FieldError[];options:Record<string,Option[]>;courtUnits?:Record<string,string>;busy:boolean;onSubmit:(v:unknown)=>void;submitLabel:string;onDirtyChange?:(dirty:boolean)=>void};
export function ContractForm({schema,initial,fields,options,courtUnits={},busy,onSubmit,submitLabel,onDirtyChange}:Props){
 const {colors}=useAppTheme();const [value,setValue]=useState(()=>initialValues(schema,initial));const [confirmation,setConfirmation]=useState('');const [localError,setLocalError]=useState('');
 useEffect(()=>{onDirtyChange?.(false);},[onDirtyChange]);
 const update=(next:unknown)=>{setValue(next);onDirtyChange?.(true);};
 const password=resolveSchema(schema).properties?.senha;const confirm=!!password?.minLength&&password.minLength>=12;
 const cnpjOnly=resolveSchema(schema).properties?.tipoDocumento?.enum?.join(',')==='CNPJ';
 return <View style={styles.form}><Fields schema={schema} value={value} update={update} path="" fields={fields} options={options} disabled={busy} courtUnits={courtUnits} cnpjOnly={cnpjOnly}/>{resolveSchema(schema).properties?.endereco&&resolveSchema(schema).properties?.latitude&&<AddressPicker value={value as Row} onChange={update} disabled={busy}/>}
 {confirm&&<View><Text style={{color:colors.text}}>Confirmar senha</Text><TextInput accessibilityLabel="Confirmar senha" secureTextEntry value={confirmation} onChangeText={text=>{setConfirmation(text);onDirtyChange?.(true);}} editable={!busy} style={[styles.input,{color:colors.text,backgroundColor:colors.surfaceMuted,borderColor:colors.border}]}/></View>}{!!localError&&<Text accessibilityRole="alert" style={{color:colors.error}}>{localError}</Text>}<PrimaryButton label={submitLabel} loading={busy} onPress={()=>{const data=normalizeForm(schema,value);if(confirm&&(data as Row).senha&&(data as Row).senha!==confirmation){setLocalError('As senhas não coincidem.');return;}setLocalError('');onSubmit(data);}}/></View>;
}
function Fields({schema,value,update,path,fields,options,disabled,courtUnits,cnpjOnly}:{schema:Schema;value:unknown;update:(v:unknown)=>void;path:string;fields:FieldError[];options:Record<string,Option[]>;disabled:boolean;courtUnits?:Record<string,string>;cnpjOnly?:boolean}){
 const {colors}=useAppTheme();const s=resolveSchema(schema);
 if(s.type==='object'){const obj=(value??{}) as Row;return <View style={styles.form}>{Object.entries(s.properties??{}).filter(([k])=>visibleField(k,obj)&&!(cnpjOnly&&k==='tipoDocumento')&&!(k==='quantidadeHoras'&&courtUnits?.[String(obj.quadraId)]==='POR_SESSAO')).map(([k,p])=><Fields key={k} schema={p} value={obj[k]} path={path?path+'.'+k:k} fields={fields} options={options} disabled={disabled} cnpjOnly={cnpjOnly} update={v=>update({...obj,[k]:v,...(['endereco','bairro','cidade','estado'].includes(k)?{latitude:undefined,longitude:undefined}:{})})}/>)}</View>;}
 const key=path.split('.').at(-1)??path,errs=fields.filter(e=>e.campo===path);
 if(s.type==='array'){
  const list=Array.isArray(value)?value:[];
  if(options[key])return <View style={styles.form}><Text style={[styles.label,{color:colors.text}]}>{label(key)}</Text>{options[key].map(o=><Pressable key={o.value} accessibilityRole="checkbox" accessibilityState={{checked:list.includes(o.value)}} disabled={disabled} onPress={()=>update(list.includes(o.value)?list.filter(x=>x!==o.value):[...list,o.value])} style={[styles.choice,{borderColor:list.includes(o.value)?colors.primary:colors.border}]}><Text style={{color:colors.text}}>{list.includes(o.value)?'✓ ':''}{o.label}</Text></Pressable>)}{errs.map((e,i)=><Text key={i} style={{color:colors.error}}>{s.format==='date'?e.mensagem.replace('AAAA-MM-DD','DD/MM/AAAA'):e.mensagem}</Text>)}</View>;
  return <View style={styles.form}><Text style={[styles.label,{color:colors.text}]}>Horários de funcionamento</Text>{list.map((v,i)=><View key={i} style={[styles.interval,{borderColor:colors.border}]}><Fields schema={s.items??{}} value={v} update={next=>update(list.map((old,n)=>i===n?next:old))} path={`[${i}]`} fields={fields} options={options} disabled={disabled}/><PrimaryButton secondary label="Remover intervalo" disabled={disabled} onPress={()=>update(list.filter((_,n)=>n!==i))}/></View>)}<PrimaryButton secondary label="Adicionar intervalo" disabled={disabled} onPress={()=>update([...list,{diaDaSemana:1,horaInicio:'08:00',horaFim:'22:00'}])}/><Text style={{color:colors.textMuted}}>Até 28 intervalos sem sobreposição. Dia 0 é domingo.</Text></View>;
 }
 const picks=options[key]??s.enum?.map(v=>({label:enumLabels[v]??v,value:v}));
 const fieldLabel=cnpjOnly&&key==='numeroDocumento'?'CNPJ':label(key);
 const raw=value===undefined||value===null?'':String(value);
 const masked=cnpjOnly&&key==='numeroDocumento'?maskCnpj(raw):key==='telefone'?maskPhone(raw):raw;
 return <View style={styles.field}>
  <Text style={[styles.label,{color:colors.text}]}>{fieldLabel}</Text>
  {s.format==='date'?<DateField value={raw} onChange={update} disabled={disabled} label={fieldLabel}/>:
   s.format==='date-time'?<DateTimeField value={raw} onChange={update} disabled={disabled} label={fieldLabel}/>:
   s.type==='boolean'?<Switch accessibilityLabel={fieldLabel} value={!!value} disabled={disabled} onValueChange={update}/>:
   picks?<View style={styles.choices}>{picks.map(o=><Pressable key={o.value} accessibilityRole="radio" accessibilityState={{selected:value===o.value}} disabled={disabled} onPress={()=>update(value===o.value?'':o.value)} style={[styles.choice,{borderColor:value===o.value?colors.primary:colors.border,backgroundColor:colors.surfaceMuted}]}><Text style={{color:colors.text}}>{value===o.value?'✓ ':''}{o.label}</Text></Pressable>)}</View>:
   <TextInput accessibilityLabel={fieldLabel} value={masked} onChangeText={text=>update(cnpjOnly&&key==='numeroDocumento'?text.replace(/\D/g,'').slice(0,14):key==='telefone'?text.replace(/\D/g,'').slice(0,11):text)} editable={!disabled&&key!=='reservaId'} secureTextEntry={key==='senha'} autoCapitalize="none" keyboardType={cnpjOnly&&key==='numeroDocumento'||key==='telefone'?'number-pad':s.format==='email'?'email-address':s.type==='number'||s.type==='integer'?'numbers-and-punctuation':'default'} maxLength={cnpjOnly&&key==='numeroDocumento'?18:s.maxLength} placeholder={s.format==='date'?'AAAA-MM-DD':s.format==='date-time'?'AAAA-MM-DDTHH:mm':key.startsWith('hora')?'HH:mm':fieldLabel} placeholderTextColor={colors.textMuted} style={[styles.input,{color:colors.text,backgroundColor:colors.surfaceMuted,borderColor:errs.length?colors.error:colors.border}]}/>}
  {s.format==='date-time'&&<Text style={{color:colors.textMuted}}>Horário local do dispositivo, convertido ao enviar.</Text>}
  {key==='senha'&&s.minLength===12&&<Text style={{color:colors.textMuted}}>De 12 a 128 caracteres.</Text>}
  {key==='dataNascimento'&&<Text style={{color:colors.textMuted}}>Cadastro para maiores de 18 anos.</Text>}
  {errs.map((e,i)=><Text accessibilityRole="alert" style={{color:colors.error}} key={i}>{e.mensagem}</Text>)}
 </View>;
}
const styles=StyleSheet.create({form:{gap:16},field:{gap:8},label:{fontWeight:'700',fontSize:14},input:{minHeight:50,borderWidth:1,borderRadius:12,paddingHorizontal:14,fontSize:16},choices:{flexDirection:'row',flexWrap:'wrap',gap:8},choice:{padding:13,borderWidth:1,borderRadius:10,minHeight:46},interval:{padding:12,borderWidth:1,borderRadius:12,gap:12}});
