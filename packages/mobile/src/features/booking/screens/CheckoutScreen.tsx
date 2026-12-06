import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { AppPage } from '@/src/components/AppPage';
import { PrimaryButton } from '@/src/components/PrimaryButton';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { useAuthSession } from '../../auth/session/AuthSessionProvider';
import { BookingSummary } from '../components/BookingSummary';
import type { BookingDraft, BookingService } from '../types/booking';
import type { BeneficioReservaResponse } from '../../live/contracts';

export function CheckoutScreen({draftId,service}:{draftId:string;service:BookingService}) {
  const router=useRouter(),{colors}=useAppTheme(),{account}=useAuthSession();
  const [draft,setDraft]=useState<BookingDraft|null>(null),[benefits,setBenefits]=useState<BeneficioReservaResponse[]>([]);
  const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const [benefitError,setBenefitError]=useState(''),[benefitAttempt,setBenefitAttempt]=useState(0),[benefitsLoading,setBenefitsLoading]=useState(true);
  useEffect(()=>{let active=true;service.getDraft(draftId).then(value=>{if(active)setDraft(value);}).catch(e=>{if(active)setError(e instanceof Error?e.message:'Não foi possível carregar a reserva.');}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[draftId,service]);
  useEffect(()=>{let active=true;service.benefits(draftId).then(items=>{if(active)setBenefits(items);}).catch(()=>{if(active)setBenefitError('Não foi possível consultar seus benefícios. Você pode continuar com o valor exibido ou tentar novamente.');}).finally(()=>{if(active)setBenefitsLoading(false);});return()=>{active=false;};},[draftId,service,benefitAttempt]);
  async function benefit(id?:string){if(busy)return;setBusy(true);setError('');try{setDraft(await service.applyBenefit(draftId,id));}catch(e){setError(e instanceof Error?e.message:'Não foi possível aplicar o benefício.');}finally{setBusy(false);}}
  return <AppPage title="Resumo da reserva" subtitle="Confira o valor e as condições antes de pagar." footer={<PrimaryButton label="Escolher pagamento" disabled={!draft||loading||busy} onPress={()=>router.push({pathname:'/booking/payment',params:{draftId}})}/>}>
    {loading?<ActivityIndicator color={colors.primary}/>:draft?<View style={{gap:18}}><BookingSummary draft={draft}/>
      <View style={{padding:18,borderRadius:16,backgroundColor:colors.surface}}><Text style={{color:colors.text,fontWeight:'800'}}>Reserva para {account?.name}</Text><Text style={{color:colors.textMuted,marginTop:8}}>{account?.email}</Text></View>
      {benefitsLoading&&<Text style={{color:colors.textMuted}}>Consultando benefícios…</Text>}
      {!!benefitError&&<View style={{gap:10}}><Text accessibilityRole="alert" style={{color:colors.textMuted}}>{benefitError}</Text><PrimaryButton secondary label="Consultar benefícios novamente" disabled={benefitsLoading||busy} onPress={()=>{setBenefitError('');setBenefitsLoading(true);setBenefitAttempt(v=>v+1);}}/></View>}
      {!!benefits.length&&<View style={{gap:10}}><Text style={{color:colors.text,fontWeight:'800'}}>Seus benefícios disponíveis</Text><PrimaryButton secondary label="Continuar sem benefício" disabled={busy} onPress={()=>void benefit()}/>{benefits.map(item=><PrimaryButton key={item.id} secondary label={`${draft.benefitId===item.id?'✓ ':''}${item.percentual}% de desconto · válido até ${new Date(item.expiraEm!).toLocaleDateString('pt-BR')}`} disabled={busy} onPress={()=>void benefit(item.id)}/>)}</View>}
      <Pressable accessibilityRole="button" onPress={()=>router.push('/booking/policy')} style={{minHeight:48,justifyContent:'center'}}><Text style={{color:colors.primary,fontWeight:'700'}}>Ver política de cancelamento →</Text></Pressable>
    </View>:<Text style={{color:colors.textMuted}}>Seleção não encontrada. Volte e escolha um horário.</Text>}
    {!!error&&<Text accessibilityRole="alert" style={{color:colors.error,marginTop:16}}>{error}</Text>}
  </AppPage>;
}
