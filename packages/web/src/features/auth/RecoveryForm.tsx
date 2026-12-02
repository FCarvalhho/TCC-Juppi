import { useState } from 'react';
import { api } from '../live/api';
import { LiveError } from '../live/client';
import { schemas } from '../live/contracts';
import { validateForm,type FieldError } from '../live/validation';
import { ContractForm } from '../live/ContractForm';
export function RecoveryForm({onBack}:{onBack:()=>void}){
  const token=new URLSearchParams(window.location.search).get('token')??'';
  const [reset,setReset]=useState(!!token),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[fields,setFields]=useState<FieldError[]>([]);
  const schema=reset?'RedefinirSenhaRequest':'SolicitarRecuperacaoRequest';
  async function submit(value:unknown){if(busy)return;setError('');setNotice('');const errors=validateForm(schema,value);setFields(errors);if(errors.length)return;setBusy(true);try{await api.call(reset?'redefinir':'solicitar_1',{body:value});setNotice(reset?'Senha atualizada. Entre com a nova senha.':'Se houver uma conta para este e-mail, as instruções serão enviadas pelo serviço de e-mail configurado.');}catch(e){setError(e instanceof Error?e.message:'Não foi possível concluir.');if(e instanceof LiveError)setFields(e.fields);}finally{setBusy(false);}}
  return <><h2>{reset?'Criar nova senha':'Recuperar acesso'}</h2><p className="muted">{reset?'Use o código recebido por e-mail.':'Informe o e-mail da sua conta.'}</p>{error&&<p className="alert error" role="alert">{error}</p>}{notice&&<p className="alert" role="status">{notice}</p>}<ContractForm key={schema} schema={schemas[schema]} initial={reset?{token}:undefined} fields={fields} options={{}} busy={busy} onSubmit={value=>void submit(value)} submitLabel={reset?'Salvar nova senha':'Enviar instruções'}/><button className="text-button" disabled={busy} onClick={()=>{setReset(!reset);setFields([]);setError('');setNotice('');}}>{reset?'Solicitar outro código':'Já tenho um código'}</button><button className="button secondary full" disabled={busy} onClick={onBack}>Voltar ao login</button></>;
}
