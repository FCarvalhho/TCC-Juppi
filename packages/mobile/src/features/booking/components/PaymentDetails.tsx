import {useEffect,useState} from 'react';
import * as Linking from 'expo-linking';
import {Text,View} from 'react-native';
import {PrimaryButton} from '../../../components/PrimaryButton';
import {useAppTheme} from '../../../theme/AppThemeProvider';
import type {Booking} from '../types/booking';

export function PaymentDetails({booking,onRefresh}:{booking:Booking;onRefresh:()=>void}){
 const {colors}=useAppTheme();
 const [now,setNow]=useState(Date.now),[opening,setOpening]=useState(false),[error,setError]=useState('');
 useEffect(()=>{if(booking.status!=='pending')return;const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer);},[booking.status]);
 const deadline=Date.parse(booking.expiresAt??'');
 const expired=Number.isFinite(deadline)&&deadline<=now;
 const seconds=Math.max(0,Math.ceil((deadline-now)/1000));
 const pending=booking.status==='pending';
 async function open(){
  if(opening)return;setError('');setOpening(true);
  try{
   const url=new URL(booking.paymentUrl??'');
   if(url.protocol!=='https:'||url.username||url.password||!(url.hostname==='asaas.com'||url.hostname.endsWith('.asaas.com')))throw new Error('Link de pagamento inválido. Atualize o status para consultar novamente.');
   await Linking.openURL(url.toString());
  }catch(e){setError(e instanceof Error?e.message:'Não foi possível abrir o Asaas. Tente novamente.');}
  finally{setOpening(false);}
 }
 return <View style={{marginTop:18,gap:14,padding:20,borderRadius:20,borderWidth:1,borderColor:colors.border,backgroundColor:colors.surface}}>
  <Text style={{color:colors.text,fontSize:20,fontWeight:'800'}}>Pagamento da reserva</Text>
  <Text style={{color:colors.text}}>Forma de pagamento: {booking.paymentMethod==='pix'?'Pix':booking.paymentMethod==='card'?'Cartão de crédito':'Consulte os detalhes do pagamento'}</Text>
  {booking.paymentEnvironment==='ASAAS_SANDBOX'&&<Text style={{color:colors.primary}}>Ambiente de testes Asaas Sandbox. Esta cobrança não movimenta dinheiro real.</Text>}
  {!!booking.checkoutId&&<View style={{gap:6}}><Text style={{color:colors.textMuted}}>Referência para retomar em outro dispositivo (toque e segure para copiar):</Text><Text selectable style={{color:colors.text}}>{booking.checkoutId}</Text></View>}
  {pending&&<Text style={{color:colors.textMuted,lineHeight:22}}>{booking.paymentMethod==='pix'?'Abra o Asaas para visualizar o QR Code ou copiar o código Pix.':'Abra o Asaas para informar os dados do cartão e concluir o pagamento.'} Depois, volte aqui para acompanhar a confirmação.</Text>}
  {pending&&Number.isFinite(deadline)&&<Text style={{color:expired?colors.error:colors.primary,fontWeight:'700'}}>{expired?'O prazo exibido terminou. Atualize para consultar a situação da reserva.':`Tempo para pagar: ${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`}</Text>}
  {pending&&booking.paymentUrl&&!expired&&<PrimaryButton label={booking.paymentMethod==='pix'?'Pagar com Pix no Asaas':'Pagar com cartão no Asaas'} loading={opening} onPress={()=>void open()}/>}
  {pending&&!booking.paymentUrl&&<Text style={{color:colors.textMuted}}>O link ainda não está disponível. Atualize o status antes de tentar novamente.</Text>}
  {!!booking.paymentNotice&&<Text style={{color:colors.textMuted,lineHeight:21}}>{booking.paymentNotice}</Text>}
  {!!error&&<Text accessibilityRole="alert" style={{color:colors.error}}>{error}</Text>}
  <PrimaryButton label={pending?'Já paguei / atualizar status':'Atualizar status'} secondary onPress={onRefresh}/>
  {pending&&<Text style={{color:colors.textMuted,fontSize:12,lineHeight:18}}>A reserva será confirmada somente após a identificação do pagamento pelo serviço.</Text>}
 </View>;
}
