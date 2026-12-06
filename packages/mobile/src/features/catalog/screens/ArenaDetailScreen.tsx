import {useEffect,useState} from 'react';
import {useRouter,type Href} from 'expo-router';
import {ActivityIndicator,Text,View} from 'react-native';
import {AppPage} from '../../../components/AppPage';
import {PrimaryButton} from '../../../components/PrimaryButton';
import {useAppTheme} from '../../../theme/AppThemeProvider';
import {api} from '../../live/api';
import type {ArenaResponse,QuadraGerenciadaResponse,QuadraResponse,ReputacaoResponse} from '../../live/contracts';
import { groupCourtModalities } from '../services/groupCourtModalities';

export function ArenaDetailScreen({id}:{id:string}){
 const router=useRouter(),{colors}=useAppTheme();
 const [arena,setArena]=useState<ArenaResponse>();const [courts,setCourts]=useState<QuadraGerenciadaResponse[]>([]);
 const [reputation,setReputation]=useState<ReputacaoResponse>();const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');const [revision,setRevision]=useState(0);
 useEffect(()=>{let active=true;Promise.all([
  api.call<ArenaResponse>('arena_1',{params:{id}}),
  api.call<QuadraResponse[]>('quadras_1',{params:{id}}),
  api.call<ReputacaoResponse>('arena_2',{params:{arena:id}}).catch(()=>undefined),
 ]).then(([place,spaces,rating])=>{if(active){setArena(place);setCourts(groupCourtModalities(spaces));setReputation(rating);setError('');}})
 .catch(cause=>{if(active)setError(cause instanceof Error?cause.message:'Não foi possível carregar a arena.');})
 .finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[id,revision]);
 const card={backgroundColor:colors.surface,borderColor:colors.border,borderWidth:1,borderRadius:18,padding:18,gap:10} as const;
 return <AppPage title="Conheça a arena" subtitle="Espaços, modalidades e avaliações da comunidade.">
  {loading?<ActivityIndicator color={colors.primary}/>:error?<View style={{gap:12}}><Text accessibilityRole="alert" style={{color:colors.error}}>{error}</Text><PrimaryButton secondary label="Tentar novamente" onPress={()=>{setLoading(true);setRevision(value=>value+1);}}/></View>:arena&&<View style={{gap:18}}>
   <View style={card}><Text accessibilityRole="header" style={{color:colors.text,fontSize:24,fontWeight:'800'}}>{arena.nome}</Text><Text style={{color:colors.textMuted}}>{[arena.endereco,arena.bairro,arena.cidade,arena.estado].filter(Boolean).join(' · ')}</Text>{!!arena.descricao&&<Text style={{color:colors.text}}>{arena.descricao}</Text>}
    <Text style={{color:colors.primary,fontWeight:'700'}}>{!reputation?'Reputação indisponível no momento':reputation.quantidadeAvaliacoes?`★ ${reputation.media?.toFixed(1)??'—'} · ${reputation.quantidadeAvaliacoes} avaliações`:'Ainda sem avaliações'}</Text>
    <PrimaryButton secondary label="Ler avaliações da arena" onPress={()=>router.push(`/arena/${id}/reviews` as Href)}/>
   </View>
   <Text style={{color:colors.text,fontSize:19,fontWeight:'800'}}>Quadras da arena</Text>
   {courts.map(court=><View key={court.id} style={card}><Text style={{color:colors.text,fontSize:18,fontWeight:'700'}}>{court.nome}</Text><Text style={{color:colors.textMuted}}>{court.modalidades?.map(sport=>sport.nome).filter(Boolean).join(', ')||court.esporte} · {court.coberta?'Coberta':'Descoberta'} · {court.iluminada?'Iluminada':'Sem iluminação'}</Text><Text style={{color:colors.primary,fontWeight:'700'}}>{(court.precoUnitario??court.precoHora??0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'})} / {court.unidadeCobranca==='POR_SESSAO'?'sessão':'hora'}</Text><PrimaryButton label="Ver quadra e horários" onPress={()=>router.push({pathname:'/venue/[id]',params:{id:court.id!}})}/></View>)}
   {!courts.length&&<Text style={{color:colors.textMuted}}>Nenhuma quadra publicada nesta arena.</Text>}
  </View>}
 </AppPage>;
}
