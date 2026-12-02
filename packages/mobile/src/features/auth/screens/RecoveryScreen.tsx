import { useState } from 'react';
import { Text,View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { AppPage } from '@/src/components/AppPage';
import { PrimaryButton } from '@/src/components/PrimaryButton';
import { useAppTheme } from '@/src/theme/AppThemeProvider';
import { api } from '../../live/api';
import { LiveError } from '../../live/client';
import { schemas } from '../../live/contracts';
import { validateForm,type FieldError } from '../../live/validation';
import { ContractForm } from '../../live/ContractForm';
export function RecoveryScreen(){
 const {token}=useLocalSearchParams<{token?:string}>(),{colors}=useAppTheme();
 const [reset,setReset]=useState(!!token),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[fields,setFields]=useState<FieldError[]>([]);
 const schema=reset?'RedefinirSenhaRequest':'SolicitarRecuperacaoRequest';
 async function submit(value:unknown){if(busy)return;setError('');setNotice('');const errors=validateForm(schema,value);setFields(errors);if(errors.length)return;setBusy(true);try{await api.call(reset?'redefinir':'solicitar_1',{body:value});setNotice(reset?'Senha atualizada. Entre com sua nova senha.':'Se houver uma conta para este e-mail, as instruções serão enviadas pelo serviço de e-mail configurado.');}catch(e){setError(e instanceof Error?e.message:'Não foi possível concluir.');if(e instanceof LiveError)setFields(e.fields);}finally{setBusy(false);}}
 return <AppPage title={reset?'Criar nova senha':'Recuperar acesso'} subtitle={reset?'Use o código recebido por e-mail.':'Informe o e-mail da sua conta.'}><View style={{gap:18}}>{!!error&&<Text accessibilityRole="alert" style={{color:colors.error}}>{error}</Text>}{!!notice&&<Text accessibilityRole="alert" style={{color:colors.success}}>{notice}</Text>}<ContractForm key={schema} schema={schemas[schema]} initial={reset?{token}:undefined} fields={fields} options={{}} busy={busy} onSubmit={value=>void submit(value)} submitLabel={reset?'Salvar nova senha':'Enviar instruções'}/><PrimaryButton secondary label={reset?'Solicitar outro código':'Já tenho um código'} disabled={busy} onPress={()=>{setReset(!reset);setFields([]);setError('');setNotice('');}}/></View></AppPage>;
}
