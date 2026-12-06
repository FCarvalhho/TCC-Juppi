import {useState} from 'react';
import {Text,TextInput,View} from 'react-native';
import {PrimaryButton} from '../../../components/PrimaryButton';
import {useAppTheme} from '../../../theme/AppThemeProvider';
import {checkoutReference} from '../lib/checkoutReference';
import type {BookingService} from '../types/booking';

export function RestorePayment({reservationId,service,onRestored}:{reservationId:string;service:BookingService;onRestored:()=>void}){
 const {colors}=useAppTheme();const [value,setValue]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function restore(){if(busy)return;setBusy(true);setError('');try{await service.resumeCheckout(checkoutReference(value),reservationId);onRestored();}catch(e){setError(e instanceof Error?e.message:'Não foi possível recuperar o pagamento.');}finally{setBusy(false);}}
 return <View style={{gap:12,marginTop:18,padding:18,borderRadius:16,borderWidth:1,borderColor:colors.border}}>
  <Text style={{color:colors.text,fontWeight:'800'}}>Pagamento iniciado em outro dispositivo?</Text>
  <Text style={{color:colors.textMuted,lineHeight:21}}>Cole a referência exibida no acompanhamento do pagamento no dispositivo original ou o link de retorno do Asaas para o Juppi. Use a mesma conta do atleta.</Text>
  <TextInput accessibilityLabel="Referência ou link de retorno do pagamento" value={value} onChangeText={setValue} editable={!busy} autoCapitalize="none" autoCorrect={false} placeholder="Referência ou link de retorno" placeholderTextColor={colors.textMuted} style={{padding:12,minHeight:48,borderWidth:1,borderColor:colors.border,borderRadius:12,color:colors.text}}/>
  {!!error&&<Text accessibilityRole="alert" style={{color:colors.error}}>{error}</Text>}
  <PrimaryButton label="Recuperar pagamento" loading={busy} disabled={!value.trim()} onPress={()=>void restore()}/>
  <Text style={{color:colors.textMuted,fontSize:12}}>Sem a referência ou o link, consulte a equipe Juppi. Não é necessário criar outra reserva.</Text>
 </View>;
}
