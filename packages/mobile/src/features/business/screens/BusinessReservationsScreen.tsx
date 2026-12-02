import { useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { PrimaryButton } from '@/src/components/PrimaryButton';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import type { Booking } from '../../booking/types/booking';
import { displayDate, localDate } from '../../booking/lib/date';
import type { OwnerWorkspaceService } from '../types/workspace';
import { WorkspacePage } from '../components/WorkspacePage';
import { WorkspaceState } from '../components/WorkspaceState';
import { WorkspaceChip } from '../components/WorkspaceChip';
import { WorkspaceBookingCard } from '../components/WorkspaceBookingCard';
import { workspaceStyles as styles } from '../components/workspaceStyles';
import { useWorkspaceResource } from '../hooks/useWorkspaceResource';
import { filterBookings } from '../lib/workspace';

export function BusinessReservationsScreen({ service }: { service: OwnerWorkspaceService }) {
  const { colors } = useAppTheme();
  const router=useRouter();
  const load = useCallback(() => service.listBookings(), [service]);
  const resource = useWorkspaceResource(load);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'all' | Booking['status']>('all');
  const [selectedDate,setSelectedDate]=useState(localDate());
  const [monthOffset,setMonthOffset]=useState(0);
  const [selected, setSelected] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const visible = filterBookings(resource.data ?? [], {query,status,date:selectedDate});
  const now=new Date();const month=new Date(now.getFullYear(),now.getMonth()+monthOffset,1);
  const year=month.getFullYear(),monthIndex=month.getMonth();
  const cells=[...Array(month.getDay()).fill(0),...Array.from({length:new Date(year,monthIndex+1,0).getDate()},(_,i)=>i+1)];
  const dateFor=(day:number)=>year+'-'+String(monthIndex+1).padStart(2,'0')+'-'+String(day).padStart(2,'0');
  async function cancel() {
    if (!selected || busy) return;
    setBusy(true); setError('');
    try { await service.cancelBooking(selected.id); setSelected(null); resource.refresh(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível cancelar a reserva.'); }
    finally { setBusy(false); }
  }
  return <WorkspacePage title="Reservas da arena" subtitle="Consulte os atletas e acompanhe a agenda dos seus espaços.">
    <PrimaryButton secondary label="Reserva presencial e recebimentos" onPress={()=>router.push('/manager/operations')}/>
    <TextInput accessibilityLabel="Buscar espaço" placeholder="Buscar espaço" placeholderTextColor={colors.textMuted} value={query} onChangeText={setQuery} style={[styles.input, { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border }]} />
    <View style={[calendarStyles.panel,{backgroundColor:colors.surface,borderColor:colors.border}]}>
      <View style={calendarStyles.navigation}><Pressable accessibilityRole="button" accessibilityLabel="Mês anterior" disabled={monthOffset===0} onPress={()=>{setMonthOffset(v=>v-1);const previous=new Date(year,monthIndex-1,1);setSelectedDate(previous.getFullYear()+'-'+String(previous.getMonth()+1).padStart(2,'0')+'-01');}} style={calendarStyles.arrow}><Text style={{color:monthOffset===0?colors.textMuted:colors.primary,fontSize:24}}>‹</Text></Pressable>
        <Text style={[calendarStyles.month,{color:colors.text}]}>{new Intl.DateTimeFormat('pt-BR',{month:'long',year:'numeric'}).format(month).replace(/^./,letter=>letter.toUpperCase())}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Próximo mês" disabled={monthOffset===3} onPress={()=>{setMonthOffset(v=>v+1);const next=new Date(year,monthIndex+1,1);setSelectedDate(next.getFullYear()+'-'+String(next.getMonth()+1).padStart(2,'0')+'-01');}} style={calendarStyles.arrow}><Text style={{color:monthOffset===3?colors.textMuted:colors.primary,fontSize:24}}>›</Text></Pressable></View>
      <View style={calendarStyles.grid}>{['D','S','T','Q','Q','S','S'].map((label,index)=><Text key={index} style={[calendarStyles.week,{color:colors.textMuted}]}>{label}</Text>)}
        {cells.map((day,index)=>day?<Pressable key={index} accessibilityRole="button" accessibilityLabel={dateFor(day)} accessibilityState={{selected:selectedDate===dateFor(day)}} onPress={()=>setSelectedDate(dateFor(day))} style={[calendarStyles.day,{backgroundColor:selectedDate===dateFor(day)?colors.primary:colors.surfaceMuted}]}><Text style={{color:selectedDate===dateFor(day)?colors.background:colors.text,fontWeight:'700'}}>{day}</Text>{(resource.data??[]).some(item=>item.date===dateFor(day))&&<View style={[calendarStyles.dot,{backgroundColor:selectedDate===dateFor(day)?colors.background:colors.primary}]}/>}</Pressable>:<View key={index} style={calendarStyles.day}/>)}
      </View>
    </View>
    <View style={styles.chips}><WorkspaceChip label="Todos os status" selected={status === 'all'} onPress={() => setStatus('all')} /><WorkspaceChip label="Confirmadas" selected={status === 'confirmed'} onPress={() => setStatus('confirmed')} /><WorkspaceChip label="Canceladas" selected={status === 'cancelled'} onPress={() => setStatus('cancelled')} /></View>
    <WorkspaceState {...resource} onRetry={resource.refresh} />
    {resource.data && <View><Text style={[calendarStyles.agendaTitle,{color:colors.text}]}>Agenda de {displayDate(selectedDate)}</Text>
      {Array.from({length:24},(_,hour)=>{const atHour=visible.filter(item=>Number(item.time.slice(0,2))===hour).sort((x,y)=>x.time.localeCompare(y.time));return <View key={hour} style={[calendarStyles.hourRow,{borderColor:colors.border}]}><Text style={[calendarStyles.hourLabel,{color:colors.textMuted}]}>{String(hour).padStart(2,'0')}:00</Text><View style={calendarStyles.hourEvents}>{atHour.length?atHour.map(booking=><WorkspaceBookingCard key={booking.id} booking={booking} action={booking.status==='confirmed'?<Pressable accessibilityRole="button" accessibilityLabel={`Cancelar reserva de ${booking.contactName} em ${displayDate(booking.date)} às ${booking.time}`} onPress={()=>{setSelected(booking);setError('');}} style={styles.link}><Text style={[styles.linkText,{color:colors.error}]}>Cancelar reserva</Text></Pressable>:undefined}/>):<Text style={{color:colors.textMuted}}>—</Text>}</View></View>;})}
      {!visible.length&&<Text style={{color:colors.textMuted,marginTop:12}}>Nenhuma reserva neste dia com os filtros atuais.</Text>}
    </View>}
    <Modal visible={selected !== null} transparent animationType="fade" onRequestClose={() => { if (!busy) setSelected(null); }}>
      <View style={styles.modalOverlay}><View style={[StyleSheet.absoluteFill, { backgroundColor: colors.background, opacity: 0.92 }]} />
        <View accessibilityViewIsModal role="dialog" aria-label="Cancelar reserva" style={[styles.modal, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text accessibilityRole="header" style={[styles.sectionTitle, { color: colors.text }]}>Cancelar esta reserva?</Text><Text style={[styles.body, { color: colors.text }]}>{selected?.venueName} · {selected && displayDate(selected.date)} às {selected?.time}</Text><Text style={[styles.body, { color: colors.textMuted }]}>O cancelamento será enviado ao serviço. Reservas online seguem as condições de reembolso ou remarcação informadas ao atleta.</Text>
          {!!error && <Text accessibilityRole="alert" style={[styles.body, { color: colors.error }]}>{error}</Text>}
          <PrimaryButton label="Manter reserva" secondary disabled={busy} onPress={() => setSelected(null)} /><PrimaryButton label="Confirmar cancelamento" loading={busy} onPress={() => void cancel()} />
        </View>
      </View>
    </Modal>
  </WorkspacePage>;
}

const calendarStyles=StyleSheet.create({panel:{borderWidth:1,borderRadius:18,padding:14,marginVertical:14},navigation:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:12},arrow:{width:44,height:44,alignItems:'center',justifyContent:'center'},month:{fontSize:17,fontWeight:'800',},grid:{flexDirection:'row',flexWrap:'wrap',gap:0},week:{width:'14.285714%',textAlign:'center',fontWeight:'700',marginBottom:4},day:{width:'14.285714%',height:44,borderRadius:10,alignItems:'center',justifyContent:'center'},dot:{width:5,height:5,borderRadius:3,position:'absolute',bottom:4},agendaTitle:{fontSize:19,fontWeight:'800',marginVertical:15},hourRow:{flexDirection:'row',borderTopWidth:1,minHeight:48,paddingVertical:9},hourLabel:{width:58,fontSize:12},hourEvents:{flex:1,gap:6}});


