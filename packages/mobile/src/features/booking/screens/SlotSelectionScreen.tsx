import {arenaSelection} from '../lib/arenaSelection';
import {DateCalendar} from '../../../components/DateTimeField';
import {category} from '../../integration/domain';
import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { AppPage } from '@/src/components/AppPage';
import { PrimaryButton } from '@/src/components/PrimaryButton';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { CATEGORY_LABELS, type CatalogService, type SportCategory, type Venue } from '@/src/features/catalog/types/catalog';
import { localDate } from '../lib/date';
import type { BookingService } from '../types/booking';

type Props = { venueId: string; catalog: CatalogService; bookings: BookingService; selection?:{inicio?:string;fim?:string;sport?:string} };

export function SlotSelectionScreen({ venueId, catalog, bookings, selection={} }: Props) {
  const router = useRouter();
  const { colors } = useAppTheme();
  const [venue, setVenue] = useState<Venue | null>(null);
  const [date, setDate] = useState(localDate());
  const [duration, setDuration] = useState(()=>{const hours=(Date.parse(selection.fim??'')-Date.parse(selection.inicio??''))/3600000;return Number.isInteger(hours)&&hours>0&&hours<=24?hours:1;});
  const [sport, setSport] = useState<SportCategory | null>(null);
  const [slots, setSlots] = useState<string[]>([]);
  const [selected, setSelected] = useState('');
  const [loading, setLoading] = useState(false);
  const [venueLoading,setVenueLoading]=useState(true);
  const [venueError,setVenueError]=useState('');
  const [venueAttempt,setVenueAttempt]=useState(0),[slotsAttempt,setSlotsAttempt]=useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    catalog.getById(venueId).then((value) => {
      if (active) { setVenue(value); if(value&&selection.inicio){const preferred=arenaSelection(selection.inicio,value.timeZone);if(preferred)setDate(preferred.date);} setSport(selection.sport?category(selection.sport):value?.categories[0]??null); }
    }).catch(() => { if (active) setVenueError('Não foi possível carregar o espaço.'); }).finally(()=>{if(active)setVenueLoading(false);});
    return () => { active = false; };
  }, [catalog, venueId, selection.sport, selection.inicio, venueAttempt]);

  useEffect(() => {
    let active = true;
    if(!venue)return;
    Promise.resolve().then(()=>{if(active){setLoading(true);setSlots([]);setSelected('');setError('');}return bookings.availableSlots(venueId,date,duration);})
      .then((value) => {if(active){setSlots(value);const preferred=selection.inicio?arenaSelection(selection.inicio,venue.timeZone):null;if(preferred?.date===date&&value.includes(preferred.time))setSelected(preferred.time);}})
      .catch(() => { if (active) setError('Não foi possível consultar os horários.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [bookings, venueId, date, duration, selection.inicio, venue, slotsAttempt]);

  async function continueBooking() {
    if (!venue || !sport || !selected || saving) return;
    setSaving(true);
    setError('');
    try {
      const draft = await bookings.createDraft({ venueId, venueName: venue.name, neighborhood: venue.neighborhood,
        sport, date, time: selected, timeZone: venue.timeZone, durationHours: duration, pricePerHour: venue.pricePerHour });
      router.push({ pathname: '/booking/checkout', params: { draftId: draft.id } });
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível selecionar o horário.'); }
    finally { setSaving(false); }
  }

  if(venueLoading)return <AppPage title="Escolher horário"><ActivityIndicator color={colors.primary}/></AppPage>;
  if(venueError||!venue)return <AppPage title="Escolher horário"><Text accessibilityRole="alert" style={{color:colors.error}}>{venueError||'Espaço não encontrado ou não está mais disponível.'}</Text><PrimaryButton label="Tentar novamente" onPress={()=>{setVenueError('');setVenueLoading(true);setVenue(null);setSelected('');setVenueAttempt(v=>v+1);}}/><PrimaryButton secondary label="Voltar ao catálogo" onPress={()=>router.replace('/(tabs)')}/></AppPage>;
  return <AppPage title="Escolher horário" subtitle={venue ? `${venue.name} · ${venue.neighborhood}` : undefined}
    footer={<PrimaryButton label="Continuar para o resumo" onPress={() => void continueBooking()} disabled={!venue || !sport || !selected || loading || !!error} loading={saving} />}>
    <Text style={[styles.heading, { color: colors.text }]}>Quando vamos jogar?</Text>
    <Text style={[styles.label, { color: colors.textMuted }]}>DATA</Text>
    <DateCalendar value={date} onChange={value=>{if(value!==date){setSelected('');setSlots([]);setLoading(true);setDate(value);}}}/>
    {venue?.unit!=='POR_SESSAO'&&<><Text style={[styles.label, { color: colors.textMuted }]}>DURAÇÃO</Text>
    <View style={styles.row}>{[...new Set([1, 2, 3,duration])].sort((a,b)=>a-b).map((hours) => <Choice key={hours} label={`${hours} ${hours === 1 ? 'hora' : 'horas'}`}
      selected={duration === hours} onPress={() => {if(hours!==duration){setSelected('');setSlots([]);setLoading(true);setDuration(hours);}}} />)}</View></>}
    {venue?.unit==='POR_SESSAO'&&<Text style={{color:colors.text}}>Uma sessão · {venue.sessionMinutes} minutos</Text>}
    {!!venue && venue.categories.length > 1 && <><Text style={[styles.label, { color: colors.textMuted }]}>ESPORTE</Text>
      <View style={styles.row}>{venue.categories.map((value) => <Choice key={value} label={CATEGORY_LABELS[value]}
        selected={sport === value} onPress={() => setSport(value)} />)}</View></>}
    <Text style={[styles.label, { color: colors.textMuted }]}>HORÁRIOS DISPONÍVEIS</Text>
    {loading ? <ActivityIndicator color={colors.primary} style={styles.loading} />
      : error ? <PrimaryButton secondary label="Consultar horários novamente" onPress={()=>{setLoading(true);setError('');setSlotsAttempt(v=>v+1);}}/> : slots.length === 0 ? <Text style={[styles.empty, { color: colors.textMuted }]}>Sem horários nesta data. Escolha outro dia.</Text>
        : <View style={styles.row}>{slots.map((slot) => <Choice key={slot} label={slot} selected={selected === slot} onPress={() => setSelected(slot)} />)}</View>}
    {!!venue && <View style={[styles.summary, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text style={{ color: colors.textMuted }}>Total estimado · {venue.unit==='POR_SESSAO'?'1 sessão':duration+' hora(s)'}</Text>
      <Text style={[styles.total, { color: colors.primary }]}>R$ {(venue.pricePerHour * (venue.unit==='POR_SESSAO'?1:duration)).toFixed(2).replace('.',',')}</Text>
    </View>}
    {!!error && <Text accessibilityRole="alert" style={{ color: colors.error, marginTop: 16 }}>{error}</Text>}
    <Text style={[styles.notice, { color: colors.textMuted }]}>Horários consultados no serviço. Confira o total e as condições na próxima etapa.</Text>
  </AppPage>;
}

function Choice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const { colors } = useAppTheme();
  return <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress}
    style={[styles.choice, { backgroundColor: selected ? colors.primary : colors.surface, borderColor: selected ? colors.primary : colors.border }]}>
    <Text style={{ color: selected ? colors.background : colors.text, fontWeight: '700' }}>{label}</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  heading: { fontSize: 25, fontWeight: '800', marginBottom: 22 }, label: { fontSize: 12, fontWeight: '800', letterSpacing: 1, marginTop: 20, marginBottom: 12 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 }, choice: { minHeight: 46, paddingHorizontal: 15, borderWidth: 1, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  loading: { marginVertical: 25 }, empty: { padding: 18 }, summary: { marginTop: 30, padding: 20, borderWidth: 1, borderRadius: 18, gap: 6 },
  total: { fontSize: 26, fontWeight: '900' }, notice: { marginTop: 20, fontSize: 12, lineHeight: 18 },
});

