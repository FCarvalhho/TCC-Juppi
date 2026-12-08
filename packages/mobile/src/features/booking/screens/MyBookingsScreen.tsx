import { FocusManagedModal } from '@/src/components/FocusManagedModal';
import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { AppPage } from '@/src/components/AppPage';
import { PrimaryButton } from '@/src/components/PrimaryButton';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { CATEGORY_LABELS } from '@/src/features/catalog/types/catalog';
import { displayDate, localDate } from '../lib/date';
import type { Booking, BookingService } from '../types/booking';
import type { CancelamentoPrevistoResponse } from '../../live/contracts';

export function MyBookingsScreen({service,view}:{service:BookingService;view:'upcoming'|'history'|'reviews'}) {
  const router=useRouter(),{colors}=useAppTheme();
  const [items,setItems]=useState<Booking[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[refresh,setRefresh]=useState(0);
  const [selected,setSelected]=useState<Booking|null>(null),[preview,setPreview]=useState<CancelamentoPrevistoResponse|null>(null),[busy,setBusy]=useState(false),[cancelError,setCancelError]=useState('');
  useFocusEffect(useCallback(()=>{void refresh;let active=true;setLoading(true);setError('');service.list().then(rows=>{if(active)setItems(rows);}).catch(e=>{if(active)setError(e instanceof Error?e.message:'Não foi possível carregar suas reservas.');}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[service,refresh]));
  const visible=items.filter(item=>view==='upcoming'?['confirmed','pending'].includes(item.status)&&item.date>=localDate():view==='history'?['cancelled','expired','completed','absent','rejected'].includes(item.status)||item.date<localDate():item.status==='completed');
  async function askCancel(item:Booking){if(busy)return;setSelected(item);setPreview(null);setCancelError('');setBusy(true);try{setPreview(await service.previewCancel(item.id));}catch(e){setCancelError(e instanceof Error?e.message:'Não foi possível consultar a prévia.');}finally{setBusy(false);}}
  async function cancel(){if(!selected||!preview?.permitido||busy)return;setBusy(true);setCancelError('');try{await service.cancel(selected.id);setSelected(null);setRefresh(v=>v+1);}catch(e){setCancelError(e instanceof Error?e.message:'Não foi possível cancelar.');}finally{setBusy(false);}}
  const title=view==='upcoming'?'Minhas reservas':view==='history'?'Histórico':'Avaliações';
  const money=(value=0)=>value.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
  return <AppPage title={title} subtitle="Acompanhe o pagamento e cada etapa da sua partida.">
    {loading?<ActivityIndicator color={colors.primary}/>:error?<View style={{gap:14}}><Text accessibilityRole="alert" style={{color:colors.error}}>{error}</Text><PrimaryButton secondary label="Tentar novamente" onPress={()=>setRefresh(v=>v+1)}/></View>:!visible.length?<View style={{gap:16,marginTop:24}}><Text style={{color:colors.text,fontSize:22,fontWeight:'800'}}>Nenhuma reserva por aqui</Text><Text style={{color:colors.textMuted}}>Escolha um espaço e consulte a disponibilidade.</Text><PrimaryButton label="Explorar espaços" onPress={()=>router.replace('/(tabs)')}/></View>:visible.map(item=><View key={item.id} style={{backgroundColor:colors.surface,borderColor:colors.border,borderWidth:1,borderRadius:18,padding:18,gap:12,marginBottom:16}}>
      <Text style={{color:colors.text,fontWeight:'800',fontSize:18}}>{item.venueName}</Text><Text style={{color:item.status==='confirmed'?colors.success:colors.textMuted}}>{item.statusLabel}</Text>
      <Text style={{color:colors.textMuted}}>{CATEGORY_LABELS[item.sport]??item.sport} · {displayDate(item.date)} · {item.time}</Text><Text style={{color:colors.primary,fontSize:18,fontWeight:'800'}}>{money(item.total)}</Text>
      <PrimaryButton secondary label={item.status==='pending'?'Acompanhar / retomar pagamento':'Ver detalhes'} onPress={()=>router.push({pathname:'/booking/confirmation/[id]',params:{id:item.id}})}/>
      {view==='upcoming'&&<PrimaryButton secondary label="Consultar cancelamento" disabled={busy} onPress={()=>void askCancel(item)}/>}
      {item.statusLabel==='CANCELADA PELO PROPRIETARIO'&&<PrimaryButton secondary label="Reembolso ou remarcação" onPress={()=>router.push({pathname:'/account/[section]',params:{section:'solutions'}})}/>}
      {view==='reviews'&&<PrimaryButton secondary label="Avaliar experiência" onPress={()=>router.push({pathname:'/booking/review/[id]',params:{id:item.id}})}/>}
    </View>)}
    <FocusManagedModal visible={!!selected} animationType="slide" onRequestClose={()=>{if(!busy)setSelected(null);}}><ScrollView contentContainerStyle={{backgroundColor:colors.background,flexGrow:1,padding:24,paddingTop:64,gap:18}}><Text style={{color:colors.text,fontSize:24,fontWeight:'800'}}>Antes de cancelar</Text><Text style={{color:colors.textMuted}}>{selected?.venueName}</Text>
      {busy&&<ActivityIndicator color={colors.primary}/>}
      {preview&&<View style={{gap:12,backgroundColor:colors.surface,padding:20,borderRadius:16}}><Text style={{color:colors.text}}>Valor pago: {money(preview.valorPago)}</Text><Text style={{color:colors.text}}>Devolução prevista: {money(preview.valorReembolso)}</Text><Text style={{color:colors.text}}>Valor retido: {money(preview.valorRetido)}</Text><Text style={{color:colors.textMuted,lineHeight:22}}>{preview.aviso}</Text><Text style={{color:colors.textMuted,lineHeight:22}}>A solicitação de devolução será processada pelo serviço. A confirmação do estorno pode ocorrer depois do cancelamento.</Text></View>}
      {!!cancelError&&<Text accessibilityRole="alert" style={{color:colors.error}}>{cancelError}</Text>}
      <PrimaryButton label="Confirmar cancelamento" disabled={!preview?.permitido||busy} onPress={()=>void cancel()}/><PrimaryButton secondary label="Manter reserva" disabled={busy} onPress={()=>setSelected(null)}/>
    </ScrollView></FocusManagedModal>
  </AppPage>;
}
