import {useEffect,useState} from 'react';
import {useRouter} from 'expo-router';
import {Text,View} from 'react-native';
import {AppPage} from '../../../components/AppPage';
import {PrimaryButton} from '../../../components/PrimaryButton';
import {useAppTheme} from '../../../theme/AppThemeProvider';
import {ContractForm} from '../../live/ContractForm';
import {api} from '../../live/api';
import {schemas,type BuscaQuadraResponse,type Schema} from '../../live/contracts';
import {loadPublicSports} from '../../integration/domain';
import {validateForm,type FieldError} from '../../live/validation';
import type {Row,Option} from '../../live/useWorkspace';
const schema:Schema={...schemas.BuscaQuadrasRequest,properties:{endereco:{type:'string',maxLength:500},cidade:{type:'string',maxLength:100},estado:{type:'string',maxLength:2},...schemas.BuscaQuadrasRequest.properties}};
export function AvailabilitySearchScreen(){
 const {colors}=useAppTheme(),router=useRouter();const [sports,setSports]=useState<Option[]>([]);const [rows,setRows]=useState<BuscaQuadraResponse[]>([]);const [fields,setFields]=useState<FieldError[]>([]);const [error,setError]=useState('');const [busy,setBusy]=useState(false);const [searched,setSearched]=useState(false);const [selection,setSelection]=useState<Record<string,string>>({});
 useEffect(()=>{let active=true;loadPublicSports().then(items=>{if(active)setSports(items.map(s=>({label:s.nome??'',value:s.id!})));}).catch(e=>{if(active)setError(e instanceof Error?e.message:'Não foi possível carregar modalidades.');});return()=>{active=false;};},[]);
 async function search(value:unknown){if(busy)return;const query={...(value as Row)};for(const k of ['endereco','cidade','estado','fusoHorario'])delete query[k];const errors=validateForm('BuscaQuadrasRequest',query);if(Date.parse(String(query.fim))<=Date.parse(String(query.inicio)))errors.push({campo:'fim',mensagem:'O término deve ser posterior ao início.'});setFields(errors);setRows([]);setSearched(false);if(errors.length){setError('Confira os campos e localize o endereço.');return;}setError('');setBusy(true);try{setRows(await api.call<BuscaQuadraResponse[]>('buscar_1',{query}));setSelection({inicio:String(query.inicio),fim:String(query.fim),sport:sports.find(s=>s.value===query.esporteId)?.label??''});setSearched(true);}catch(e){setError(e instanceof Error?e.message:'Falha ao buscar quadras.');}finally{setBusy(false);}}
 return <AppPage title="Quadras disponíveis" subtitle="Informe o endereço de referência e o período desejado."><Text style={{color:colors.textMuted,marginBottom:16}}>Selecione um endereço encontrado para pesquisar nas proximidades. Os valores e horários finais serão conferidos na reserva.</Text><ContractForm schema={schema} initial={{raioKm:20}} fields={fields} options={{esporteId:sports}} busy={busy} submitLabel="Buscar disponibilidade" onSubmit={value=>void search(value)}/>{!!error&&<Text accessibilityRole="alert" style={{color:colors.error,marginTop:16}}>{error}</Text>}{searched&&!rows.length&&<Text style={{color:colors.textMuted,marginTop:16}}>Nenhuma quadra disponível para esses filtros.</Text>}{rows.map(row=><View key={row.quadraId} style={{padding:18,marginTop:16,gap:12,borderRadius:16,backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border}}><Text style={{color:colors.text,fontWeight:'700'}}>{row.nomeArena} · {row.nomeQuadra}</Text><Text style={{color:colors.textMuted}}>{row.distanciaKm?.toFixed(1)} km · {(row.precoUnitario??row.precoHora??0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})} / {row.unidadeCobranca==='POR_SESSAO'?'sessão':'hora'}</Text><PrimaryButton label="Ver quadra e horários" onPress={()=>router.push({pathname:'/venue/[id]',params:{id:row.quadraId!,...selection}})}/></View>)}</AppPage>;
}
