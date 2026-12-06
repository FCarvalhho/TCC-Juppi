import { findAddresses, findAddressesByCep } from '../services/addressLookup';
import { LocationPickerMap, type LocationPoint } from '../components/LocationPickerMap';
import type { EnderecoGeocodificadoResponse } from '../../live/contracts';
import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { AppPage } from '@/src/components/AppPage';
import { PrimaryButton } from '@/src/components/PrimaryButton';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { CATEGORY_LABELS, type SportCategory } from '@/src/features/catalog/types/catalog';
import type { BusinessService, BusinessVenue } from '../types/business';

const amenityOptions = ['Iluminação', 'Coberta'];

export function BusinessSetupScreen({ step, service, venueId }: { step: 1 | 2; service: BusinessService; venueId?: string }) {
  const router = useRouter();
  const { colors } = useAppTheme();
  const [venue, setVenue] = useState<BusinessVenue | null>(null);
  const [sports,setSports]=useState<{value:SportCategory;label:string}[]>([]);
  const [price, setPrice] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  function retry() { setLoading(true); setError(''); setLoadError(false); setAttempt(value => value + 1); }
  const [matches,setMatches]=useState<EnderecoGeocodificadoResponse[]>([]);
  const [matchedAddress,setMatchedAddress]=useState('');
  const addressKey=venue?[venue.address,venue.neighborhood,venue.city,venue.state].join('|'):'';
  const [locationMode,setLocationMode]=useState<'address'|'cep'|'map'>('address');
  const [cep,setCep]=useState('');
  const [pendingPoint,setPendingPoint]=useState<(LocationPoint & {timeZone?:string})|null>(null);
  const searchKey=`${locationMode}|${locationMode==='cep'?cep:addressKey}`;
  const visibleMatches=matchedAddress===searchKey?matches:[];
  const [locating,setLocating]=useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([service.get(),service.listSports()]).then(([result,options]) => { if (active) { setSports(options);setVenue(result); setPrice(result.pricePerHour ? String(result.pricePerHour) : ''); } })
      .catch(() => { if (active) { setLoadError(true); setError('Não foi possível carregar o cadastro.'); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [service, attempt]);

  function update(changes: Partial<BusinessVenue>) { setVenue((current) => current ? { ...current, ...changes } : current); }
  function changeAddress(changes: Partial<BusinessVenue>) { update({...changes,latitude:'',longitude:''});setMatches([]);setPendingPoint(null); }
  async function locate() {
    if(!venue)return;
    if(locationMode==='address'&&(!venue.address.trim()||!venue.city.trim()||!venue.state?.trim())){setError('Informe endereço, cidade e UF para localizar o espaço.');return;}
    if(locationMode==='cep'&&cep.replace(/\D/g,'').length!==8){setError('Informe um CEP com 8 dígitos.');return;}
    setLocating(true);setError('');setMatches([]);
    try{const results=locationMode==='cep'?await findAddressesByCep(cep):await findAddresses(venue.address,venue.neighborhood,venue.city,venue.state??'');setMatches(results);setMatchedAddress(searchKey);if(!results.length)setError('Endereço não encontrado. Confira os dados ou marque o ponto no mapa.');}
    catch(e){setError(e instanceof Error?e.message:'Não foi possível consultar o endereço.');}
    finally{setLocating(false);}
  }
  function toggleAmenity(value: string) {
    if (!venue) return;
    update({ amenities: venue.amenities.includes(value) ? venue.amenities.filter((item) => item !== value) : [...venue.amenities, value] });
  }

  async function next() {
    if (!venue) return;
    if(step===1&&!sports.some(option=>option.value===venue.sport)){setError('Selecione uma modalidade disponível antes de continuar.');return;}
    const parsedPrice = Number(price.replace(',', '.'));
    if (step === 1 && (!venue.name.trim() || !venue.city.trim() || !venue.address.trim() || !Number.isFinite(parsedPrice) || parsedPrice < 0.01 || parsedPrice > 99999999.99)) {
      setError('Preencha nome, endereço, cidade e um preço de R$ 0,01 a R$ 99.999.999,99.'); return;
    }
    if(step===1&&(!venue.latitude?.trim()||!venue.longitude?.trim())){setError('Localize e selecione o endereço antes de continuar.');return;}
    setSaving(true);
    setError('');
    try {
      await service.update({ ...venue, pricePerHour: parsedPrice });
      if (step === 1) router.push({ pathname: '/business/setup', params: { step: '2', ...(venueId ? { id: venueId } : {}) } });
      else router.push({ pathname: '/business/submit', params: venueId ? { id: venueId } : {} });
    } catch (cause) { setError(cause instanceof Error?cause.message:'Não foi possível salvar. Tente novamente.'); }
    finally { setSaving(false); }
  }

  return <AppPage title={step === 1 ? 'Dados do espaço' : 'Comodidades e descrição'} subtitle={`Cadastro do espaço · etapa ${step} de 2`}
    footer={<PrimaryButton label={step === 1 ? 'Continuar' : 'Revisar cadastro'} onPress={() => void next()} disabled={!venue || loading || loadError} loading={saving} />}>
    {loading ? <ActivityIndicator color={colors.primary} /> : !venue ? <Text style={{ color: colors.error }}>Cadastro indisponível.</Text> : step === 1 ? <>
      <Text style={[styles.heading, { color: colors.text }]}>Conte sobre a sua quadra</Text>
      <Text style={{color: colors.textMuted, marginBottom: 16}}>{venueId ? 'Para configurar a unidade de cobrança e os horários de funcionamento, acesse Arenas, quadras e horários na área do gestor.' : 'Neste cadastro inicial, a cobrança é por hora. Para configurar cobrança por sessão e horários de funcionamento, acesse Arenas, quadras e horários na área do gestor.'}</Text>
      <Field label="Nome do espaço" maxLength={50} value={venue.name} onChangeText={(value) => update({ name: value })} />
      <Field label="Endereço" maxLength={500} value={venue.address} onChangeText={(value) => changeAddress({ address: value })} />
      <Field label="Bairro" maxLength={100} value={venue.neighborhood} onChangeText={(value) => changeAddress({ neighborhood: value })} />
      <Field label="Cidade" maxLength={100} value={venue.city} onChangeText={(value) => changeAddress({ city: value })} />
      <Field label="UF (sigla)" value={venue.state??''} onChangeText={state=>changeAddress({state:state.replace(/[^a-zA-Z]/g,'').toUpperCase().slice(0,2)})}/>
      <Text style={[styles.label,{color:colors.text}]}>Como deseja localizar?</Text>
      <View style={styles.wrap}><Chip label="Por endereço" selected={locationMode==='address'} onPress={()=>{setLocationMode('address');setPendingPoint(null);setError('');}}/>
        <Chip label="Por CEP" selected={locationMode==='cep'} onPress={()=>{setLocationMode('cep');setPendingPoint(null);setError('');}}/>
        <Chip label="Marcar no mapa" selected={locationMode==='map'} onPress={()=>{setLocationMode('map');setPendingPoint(null);setError('');}}/></View>
      {locationMode==='cep'&&<View style={styles.field}><Text style={[styles.label,{color:colors.text}]}>CEP</Text><TextInput accessibilityLabel="CEP" value={cep} onChangeText={value=>{const digits=value.replace(/\D/g,'').slice(0,8);setCep(digits.replace(/^(\d{5})(\d)/,'$1-$2'));setPendingPoint(null);}} keyboardType="number-pad" maxLength={9} placeholder="00000-000" placeholderTextColor={colors.textMuted} style={[styles.input,{color:colors.text,backgroundColor:colors.surface,borderColor:colors.border}]}/></View>}
      {locationMode!=='map'&&<PrimaryButton label={locating?'Buscando…':locationMode==='cep'?'Buscar pelo CEP':'Buscar pelo endereço'} secondary disabled={locating||saving} onPress={()=>void locate()}/>}
      {visibleMatches.map((match,index)=><Pressable key={`${match.latitude}-${match.longitude}-${index}`} accessibilityRole="button" accessibilityLabel={match.enderecoFormatado||'Selecionar endereço'} onPress={()=>{setPendingPoint({latitude:match.latitude!,longitude:match.longitude!,timeZone:match.fusoHorario});setError('');}} style={[styles.addressChoice,{borderColor:colors.border,backgroundColor:colors.surface}]}><Text style={{color:colors.text}}>{index+1}. {match.enderecoFormatado||'Endereço encontrado'}</Text></Pressable>)}
      <Text style={{color:colors.textMuted,marginVertical:10}}>{locationMode==='map'?'Toque no mapa, arraste o marcador ou use o zoom para escolher o ponto.':'Selecione um resultado ou toque no mapa para ajustar o ponto.'}</Text>
      <LocationPickerMap choices={visibleMatches.map(match=>({latitude:match.latitude!,longitude:match.longitude!}))}
        selected={pendingPoint??(visibleMatches.length?undefined:venue.latitude&&venue.longitude?{latitude:Number(venue.latitude),longitude:Number(venue.longitude)}:undefined)}
        onChoose={point=>{setPendingPoint(point);setError('');}}/>
      {!!pendingPoint&&<PrimaryButton label="Confirmar localização" disabled={saving} onPress={()=>{update({latitude:String(pendingPoint.latitude),longitude:String(pendingPoint.longitude),timeZone:pendingPoint.timeZone??venue.timeZone??'America/Sao_Paulo'});setPendingPoint(null);}}/>}
      {!!venue.latitude?.trim()&&!!venue.longitude?.trim()&&!pendingPoint&&<Text style={{color:colors.success,marginBottom:12}}>Localização confirmada. Você pode continuar.</Text>}
      <Text style={[styles.label, { color: colors.text }]}>Esporte principal</Text>
      <View style={styles.wrap}>{venueId ? <Text style={{color:colors.textMuted}}>{CATEGORY_LABELS[venue.sport]??venue.sport} · Para alterar modalidades, acesse Arenas, quadras e horários.</Text> : sports.map(sport=><Chip key={sport.value} label={sport.label} selected={venue.sport===sport.value} onPress={()=>update({sport:sport.value})}/>)}</View>
      <Field label={venue.unit==='POR_SESSAO'?'Preço por sessão (R$)':'Preço por hora (R$)'} value={price} onChangeText={setPrice} keyboardType="decimal-pad" />
    </> : <>
      <Text style={[styles.heading, { color: colors.text }]}>Deixe seu espaço atraente</Text>
      <Text style={[styles.label, { color: colors.text }]}>Comodidades</Text>
      <View style={styles.wrap}>{amenityOptions.map((item) => <Chip key={item} label={item} selected={venue.amenities.includes(item)} onPress={() => toggleAmenity(item)} />)}</View>
      <Field label="Descrição" maxLength={2000} value={venue.description} onChangeText={(value) => update({ description: value })} multiline />
    </>}
    {loadError && !loading && <PrimaryButton label="Tentar carregar novamente" secondary onPress={retry} />}
    {!!error && <Text accessibilityRole="alert" style={{ color: colors.error, marginTop: 16 }}>{error}</Text>}
  </AppPage>;
}

function Field({ label, value, onChangeText, keyboardType, multiline, maxLength }: { label: string; value: string; onChangeText: (value: string) => void; keyboardType?: 'decimal-pad'; multiline?: boolean; maxLength?:number }) {
  const { colors } = useAppTheme();
  return <View style={styles.field}><Text style={[styles.label, { color: colors.text }]}>{label}</Text>
    <TextInput accessibilityLabel={label} maxLength={maxLength} value={value} onChangeText={onChangeText} keyboardType={keyboardType} multiline={multiline}
      placeholder={`Digite ${label.toLocaleLowerCase('pt-BR')}`} placeholderTextColor={colors.textMuted}
      style={[styles.input, multiline && styles.multiline, { color: colors.text, backgroundColor: colors.surface, borderColor: colors.border }]} /></View>;
}

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const { colors } = useAppTheme();
  return <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress}
    style={[styles.chip, { backgroundColor: selected ? colors.primary : colors.surface, borderColor: selected ? colors.primary : colors.border }]}>
    <Text style={{ color: selected ? colors.background : colors.text, fontWeight: '700' }}>{label}</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  heading: { fontSize: 24, fontWeight: '900', marginBottom: 10 }, field: { marginBottom: 13 }, label: { fontSize: 14, fontWeight: '800', marginTop: 13, marginBottom: 8 },
  input: { minHeight: 52, borderWidth: 1, borderRadius: 15, paddingHorizontal: 15, fontSize: 15 }, multiline: { height: 120, paddingTop: 14, textAlignVertical: 'top' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginBottom: 13 }, chip: { minHeight: 44, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, justifyContent: 'center' },
  addressChoice: { minHeight:48,borderWidth:1,borderRadius:12,padding:12,justifyContent:'center',marginTop:8 },
});
