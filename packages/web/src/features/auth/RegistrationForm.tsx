import { useRef, useState } from 'react';
import { registerAccount, signupFieldErrors } from './signupService';
import { maskDocument, maskPhone } from '../../lib/inputMasks';
import { LiveError } from '../live/client';
import { Icon } from '../../components/Icon';

export function RegistrationForm({ onBack }: { onBack: () => void }) {
  const [name, setName] = useState(''), [email, setEmail] = useState(''), [password, setPassword] = useState(''), [confirmation, setConfirmation] = useState('');
  const [document, setDocument] = useState(''), [phone, setPhone] = useState('');
  const [showPassword,setShowPassword]=useState(false);
  const [showConfirmation,setShowConfirmation]=useState(false);
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [success, setSuccess] = useState('');
  const submitting = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const [fields, setFields] = useState<Record<string,string>>({});
  const [touched, setTouched] = useState<Record<string,boolean>>({});
  const currentErrors = signupFieldErrors({name,email,password,document,phone}, confirmation);
  const complete = !Object.keys(currentErrors).length;
  const update = (key:string, setter:(value:string)=>void, value:string) => { setter(value); setTouched(previous=>({...previous,[key]:true})); setFields(previous=>({...previous,[key]:''})); setError(''); };
  const invalid = (key: string) => ({ name: key, 'aria-invalid': !!(fields[key] || (touched[key] && currentErrors[key])), 'aria-describedby': fields[key] || (touched[key] && currentErrors[key]) ? 'signup-' + key : undefined });
  const message = (key: string) => { const error=fields[key] || (touched[key] ? currentErrors[key] : ''); return error ? <small id={'signup-' + key} className="live-error" role="alert">{error}</small> : null; };
  async function submit() {
    if (submitting.current || success) return;
    setError('');
    const errors = signupFieldErrors({name,email,password,document,phone}, confirmation); setFields(errors);
    const first = ['name','document','phone','email','password','confirmation'].find(key => errors[key]);
    if (first) { setError('Confira os campos indicados.'); (formRef.current?.elements.namedItem(first) as HTMLInputElement | null)?.focus(); return; }
    submitting.current = true;
    setBusy(true);
    try { setSuccess(await registerAccount({ name, email, password, document, phone })); setPassword(''); setConfirmation(''); }
    catch (e) { if(e instanceof LiveError&&e.fields.length){const names:Record<string,string>={razaoSocial:'name',numeroDocumento:'document',telefone:'phone',email:'email',senha:'password'};setFields(Object.fromEntries(e.fields.map(field=>[names[field.campo]??field.campo,field.mensagem])));}setError(e instanceof Error ? e.message : 'Não foi possível cadastrar.'); }
    finally { submitting.current = false; setBusy(false); }
  }
  return <><h2>Criar minha conta</h2>{!success && <form ref={formRef} noValidate onSubmit={e => { e.preventDefault(); void submit(); }}>
    <fieldset disabled={busy} style={{ border: 0, padding: 0, margin: 0 }}>
      <label>Razão social / nome do titular<input required {...invalid('name')} value={name} maxLength={150} onBlur={()=>setTouched(v=>({...v,name:true}))} onChange={e => update('name',setName,e.target.value)} />{message('name')}</label>
      <label>CPF ou CNPJ<input required {...invalid('document')} value={document} inputMode="numeric" maxLength={18} onBlur={()=>setTouched(v=>({...v,document:true}))} onChange={e => update('document',setDocument,maskDocument(e.target.value))} />{message('document')}</label>
      <label>Telefone<input type="tel" autoComplete="tel" {...invalid('phone')} value={phone} maxLength={15} onBlur={()=>setTouched(v=>({...v,phone:true}))} onChange={e => update('phone',setPhone,maskPhone(e.target.value))} />{message('phone')}</label>
      <label>E-mail<input type="email" maxLength={255} required autoComplete="email" {...invalid('email')} value={email} onBlur={()=>setTouched(v=>({...v,email:true}))} onChange={e => update('email',setEmail,e.target.value)} />{message('email')}</label>
      <label>Senha (12 a 128 caracteres)<span className="signup-password-field"><input type={showPassword?'text':'password'} minLength={12} maxLength={128} required autoComplete="new-password" {...invalid('password')} value={password} onBlur={()=>setTouched(v=>({...v,password:true}))} onChange={e => update('password',setPassword,e.target.value)} /><button type="button" className="signup-password-toggle" aria-label={showPassword?'Ocultar senha':'Mostrar senha'} aria-pressed={showPassword} title={showPassword?'Ocultar senha':'Mostrar senha'} onClick={()=>setShowPassword(value=>!value)}><Icon name={showPassword?'eyeOff':'eye'} size={21}/></button></span>{message('password')}</label>
      <label>Confirmar senha<span className="signup-password-field"><input type={showConfirmation?'text':'password'} required autoComplete="new-password" {...invalid('confirmation')} value={confirmation} onBlur={()=>setTouched(v=>({...v,confirmation:true}))} onChange={e => update('confirmation',setConfirmation,e.target.value)} /><button type="button" className="signup-password-toggle" aria-label={showConfirmation?'Ocultar confirmação de senha':'Mostrar confirmação de senha'} aria-pressed={showConfirmation} title={showConfirmation?'Ocultar confirmação de senha':'Mostrar confirmação de senha'} onClick={()=>setShowConfirmation(value=>!value)}><Icon name={showConfirmation?'eyeOff':'eye'} size={21}/></button></span>{message('confirmation')}</label>
      <button className="button primary full signup-submit" disabled={busy||!complete}>{busy ? 'Criando conta…' : 'Criar conta'}</button>
    </fieldset>
  </form>}
  {error && <p className="alert error" role="alert">{error}</p>}{success && <p className="alert" role="status">{success}</p>}
  <button className="button secondary full" disabled={busy} onClick={onBack}>Voltar para entrar</button></>;
}

