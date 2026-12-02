import { RecoveryForm } from './RecoveryForm';
import { RegistrationForm } from './RegistrationForm';
import { useState } from 'react';
import type { AuthAccount } from '../../types/api';
import { authService } from './authService';

export function LoginScreen({ onLogin }: { onLogin: (account: AuthAccount) => void }) {
  const [recovering,setRecovering]=useState(new URLSearchParams(window.location.search).has('token'));
  const [registering,setRegistering]=useState(false);
  const [athleteEntry,setAthleteEntry]=useState(false);
  const mobileUrl=(import.meta.env.VITE_MOBILE_APP_URL as string | undefined) || 'juppi://';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return <main className="login-layout">
    <section className="login-story">
      <a className="brand" href="#"><img src="/juppi.png" alt="" /><span>juppi<span className="brand-dot">.</span></span></a>
      <div><span className="eyebrow light">MAIS JOGO. MENOS COMPLICAÇÃO.</span><h1>O próximo grande<br />jogo começa aqui.</h1><p>Seu espaço, sua agenda e sua comunidade.<br />Tudo conectado para o esporte acontecer.</p><div className="court-art" aria-hidden="true"><span /><i /><b /></div></div>
      <p className="login-footer">Feito para quem vive o esporte.</p>
    </section>
    <section className="login-form-wrap"><div className="login-form">
      {recovering ? <RecoveryForm onBack={()=>setRecovering(false)}/> : athleteEntry ? <div className="athlete-entry"><span className="athlete-entry-icon" aria-hidden="true">↗</span><span className="eyebrow">PARA ATLETAS</span><h2>Seu jogo continua no celular.</h2><p className="muted">Cadastro, reservas e seu perfil de atleta ficam no aplicativo Juppi.</p><a className="button primary full" href={mobileUrl}>Abrir aplicativo Juppi</a><p className="athlete-entry-note">Se o aplicativo ainda não estiver instalado, peça à equipe Juppi o acesso à versão de testes.</p><button type="button" className="button secondary full" onClick={()=>setAthleteEntry(false)}>Sou gestor ou administrador</button></div> : registering ? <RegistrationForm onBack={()=>setRegistering(false)}/> : <><span className="eyebrow">BEM-VINDO AO JUPPI</span><h2>Vamos entrar em quadra?</h2><p className="muted">Acesse o painel de gestão e administração da Juppi.</p>
      <form onSubmit={async (event) => { event.preventDefault(); setBusy(true); setError(''); try { onLogin(await authService.login({ email, password })); } catch (err) { if (err instanceof Error && err.message.includes('atletas está disponível')) setAthleteEntry(true); else setError(err instanceof Error ? err.message : 'Não foi possível entrar.'); } finally { setBusy(false); } }}>
        <label>E-mail<input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} /></label>
        <label>Senha<input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
        {error && <p className="alert error" role="alert">{error}</p>}
        <button className="button primary full" disabled={busy}>{busy ? 'Entrando…' : 'Entrar na minha conta'}</button>
      </form>
      <button className="text-button" type="button" onClick={()=>setRecovering(true)}>Esqueci minha senha</button>
      <button className="button secondary full" onClick={()=>setRegistering(true)}>Criar conta de gestor</button>
      <button type="button" className="athlete-entry-link" onClick={()=>setAthleteEntry(true)}>Sou atleta <span aria-hidden="true">→</span></button></>}
    </div></section>
  </main>;
}

