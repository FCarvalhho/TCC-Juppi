import {useEffect,useState} from 'react';
import {ActivityIndicator,Text} from 'react-native';
import {useRouter} from 'expo-router';
import {AppPage} from '../../../components/AppPage';
import {PrimaryButton} from '../../../components/PrimaryButton';
import {useAppTheme} from '../../../theme/AppThemeProvider';
import {useAuthSession} from '../../auth/session/AuthSessionProvider';
import {LoginScreen} from '../../auth/screens/LoginScreen';
import {authService,bookingService} from '../../integration/services';

export function PaymentReturnScreen({checkout}:{checkout:string}){
 const {account}=useAuthSession(),{colors}=useAppTheme(),router=useRouter();
 const [error,setError]=useState(''),[attempt,setAttempt]=useState(0),[login,setLogin]=useState(false);
 const valid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(checkout);
 useEffect(()=>{
  if(!valid||account?.role!=='athlete')return;
  let active=true;
  bookingService.resumeCheckout(checkout).then(booking=>{if(active)router.replace({pathname:'/booking/confirmation/[id]',params:{id:booking.id}});}).catch(e=>{if(active)setError(e instanceof Error?e.message:'Não foi possível consultar o pagamento.');});
  return()=>{active=false;};
 },[checkout,valid,account,attempt,router]);
 if(login&&!account)return <LoginScreen service={authService} returnCheckout={checkout}/>;
 return <AppPage title="Retorno do pagamento" subtitle="Vamos consultar a situação da sua reserva.">
  {!valid?<Text style={{color:colors.error}}>Referência de pagamento inválida.</Text>:!account?<><Text style={{color:colors.textMuted}}>Entre na conta que iniciou a reserva para acompanhar o pagamento.</Text><PrimaryButton label="Entrar na minha conta" onPress={()=>setLogin(true)}/></>:account.role!=='athlete'?<Text style={{color:colors.textMuted}}>Use seu perfil de atleta para consultar esta reserva.</Text>:error?<><Text accessibilityRole="alert" style={{color:colors.error}}>{error}</Text><PrimaryButton label="Tentar novamente" onPress={()=>{setError('');setAttempt(v=>v+1);}}/></>:<ActivityIndicator color={colors.primary}/>}
 </AppPage>;
}
