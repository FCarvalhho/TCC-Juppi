import { RecoveryForm } from './RecoveryForm';
import { RegistrationForm } from './RegistrationForm';
import { useState } from 'react';
import type { AuthAccount } from '../../types/api';
import { authService } from './authService';
import { toQR } from 'toqr';
import { Icon } from '../../components/Icon';

function ExpoQr({url}:{url:string}) {
  const matrix=toQR(url), size=Math.sqrt(matrix.length);
  let path='';
  for(let row=0;row<size;row++)for(let column=0;column<size;column++)if(matrix[row*size+column])path+=`M${column+4} ${row+4}h1v1h-1z`;
  return <svg className="expo-qr" viewBox={`0 0 ${size+8} ${size+8}`} role="img" aria-label="QR Code para abrir o aplicativo Juppi no Expo Go"><rect width={size+8} height={size+8} fill="#fff"/><path d={path} fill="#092c52"/></svg>;
}

export function LoginScreen({ onLogin }: { onLogin: (account: AuthAccount) => void }) {
  const [recovering,setRecovering]=useState(new URLSearchParams(window.location.search).has('token'));
  const [registering,setRegistering]=useState(false);
  const [athleteEntry,setAthleteEntry]=useState(false);
  const mobileUrl=(import.meta.env.VITE_EXPO_GO_URL as string | undefined) || `exp://${window.location.hostname}:8082`;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return <main className="login-layout">
    <section className="login-story">
      <a className="brand" href="#"><img src="/juppi.png" alt="" /><span>juppi<span className="brand-dot">.</span></span></a>
      <div><span className="eyebrow light">MAIS JOGO. MENOS COMPLICAÇÃO.</span><h1>O próximo grande<br />jogo começa aqui.</h1><p>Seu espaço, sua agenda e sua comunidade.<br />Tudo conectado para o esporte acontecer.</p><div className="court-art" aria-hidden="true"><span /><i /><b /></div></div>
      <p className="login-footer">Feito para quem vive o esporte.</p>
    </section>
    <section className="login-form-wrap"><div className="login-form">
      {recovering ? <RecoveryForm onBack={()=>setRecovering(false)}/> : athleteEntry ? <div className="athlete-entry"><span className="athlete-entry-icon" aria-hidden="true">↗</span><span className="eyebrow">PARA ATLETAS</span><h2>Seu jogo continua no celular.</h2><p className="muted">Cadastro, reservas e seu perfil de atleta ficam no aplicativo Juppi.</p><ExpoQr url={mobileUrl}/><p className="muted">Leia o código com o Expo Go enquanto o servidor mobile estiver ligado na mesma rede.</p><a className="button primary full" href={mobileUrl}>Abrir no Expo Go</a><p className="athlete-entry-note">Se o aplicativo ainda não estiver instalado, peça à equipe Juppi o acesso à versão de testes.</p><button type="button" className="button secondary full" onClick={()=>setAthleteEntry(false)}>Sou gestor ou administrador</button></div> : registering ? <RegistrationForm onBack={()=>setRegistering(false)}/> : <><span className="eyebrow">BEM-VINDO AO JUPPI</span><h2>Vamos entrar em quadra?</h2><p className="muted">Acesse o painel de gestão e administração da Juppi.</p>
      <form onSubmit={async (event) => { event.preventDefault(); setBusy(true); setError(''); try { onLogin(await authService.login({ email, password })); } catch (err) { if (err instanceof Error && err.message.includes('atletas está disponível')) setAthleteEntry(true); else setError(err instanceof Error ? err.message : 'Não foi possível entrar.'); } finally { setBusy(false); } }}>
        <label>E-mail<input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
        <label>Senha<span className="signup-password-field"><input type={showPassword?'text':'password'} autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} /><button type="button" className="signup-password-toggle" aria-label={showPassword?'Ocultar senha':'Mostrar senha'} aria-pressed={showPassword} title={showPassword?'Ocultar senha':'Mostrar senha'} onClick={()=>setShowPassword(value=>!value)}><Icon name={showPassword?'eyeOff':'eye'} size={21}/></button></span></label>
        {error && <p className="alert error" role="alert">{error}</p>}
        <button className="button primary full" disabled={busy||!email.trim()||!password}>{busy ? 'Entrando…' : 'Entrar na minha conta'}</button>
      </form>
      <button className="text-button" type="button" onClick={()=>setRecovering(true)}>Esqueci minha senha</button>
      <button className="button secondary full" onClick={()=>setRegistering(true)}>Criar conta de gestor</button>
      <button type="button" className="athlete-entry-link" onClick={()=>setAthleteEntry(true)}>Sou atleta <span aria-hidden="true">→</span></button></>}
    </div></section>
  </main>;
}

