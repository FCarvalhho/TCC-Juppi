import {api} from './features/live/api';
import { OperationsScreen } from './features/management/OperationsScreen';
import { ProfileEditor } from './features/profile/ProfileEditor';
import { useEffect, useState } from 'react';
import type { AuthAccount } from './types/api';
import type { Venue } from './types/api';
import { Icon } from './components/Icon';
import { LoginScreen } from './features/auth/LoginScreen';
import { authService } from './features/auth/authService';
import { OverviewScreen } from './features/management/OverviewScreen';
import { BookingsScreen } from './features/management/BookingsScreen';
import { VenuesScreen } from './features/management/VenuesScreen';
import { AdminScreen } from './features/admin/AdminScreen';
import { ApiClientError } from './lib/apiClient';

const ownerMenu = [
  { id: 'inicio', label: 'Visão geral', icon: 'grid' },
  { id: 'reservas', label: 'Reservas', icon: 'calendar' },
  { id: 'espacos', label: 'Meus espaços', icon: 'court' },
  { id: 'operacao', label: 'Arenas e operação', icon: 'building' },
] as const;
const adminMenu = [
  { id: 'inicio', label: 'Visão geral', icon: 'grid' },
  { id: 'arenas', label: 'Arenas', icon: 'court' },
  { id: 'contas', label: 'Contas', icon: 'user' },
  { id: 'modalidades', label: 'Modalidades', icon: 'tag' },
] as const;

function App() {
  const [account, setAccount] = useState<AuthAccount | null>(null);
  const [ready, setReady] = useState(false);
  const [bootError, setBootError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [hash, setHash] = useState(window.location.hash.slice(1) || 'inicio');
  const [revision, setRevision] = useState(0);
  const [editVenue, setEditVenue] = useState<Venue | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const [theme,setTheme]=useState<'system'|'light'|'dark'>(()=>{const saved=localStorage.getItem('juppi-web-theme');return saved==='light'||saved==='dark'?saved:'system';});
  useEffect(()=>{document.documentElement.dataset.theme=theme;localStorage.setItem('juppi-web-theme',theme);},[theme]);
  useEffect(()=>api.onSessionExpired(()=>{setAccount(null);setReady(true);setBootError('');}),[]);
  const refresh = () => setRevision((value) => value + 1);
  useEffect(() => {
    const controller = new AbortController();
    authService.session(controller.signal).then((current) => {
      if (!controller.signal.aborted) { setAccount(current); setReady(true); }
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return;
      if (!(error instanceof ApiClientError && error.status === 401)) setBootError(error instanceof Error ? error.message : 'Não foi possível consultar sua sessão.');
      setReady(true);
    });
    return () => controller.abort();
  }, [attempt]);
  useEffect(() => {
    const changed = () => {
      const next = window.location.hash.slice(1) || 'inicio';
      if (next === 'main-content') return;
      setHash(next);
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', changed);
    return () => window.removeEventListener('hashchange', changed);
  }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [account?.id]);
  const logout = async () => {
    setLoggingOut(true); setLogoutError('');
    try { await authService.logout(); setAccount(null); window.location.hash = ''; }
    catch (error) {
      if (error instanceof ApiClientError && error.status === 401) setAccount(null);
      else setLogoutError(error instanceof Error ? error.message : 'Não foi possível sair.');
    } finally { setLoggingOut(false); }
  };
  if (!ready) return <main className="boot-screen" role="status"><img src="/juppi.png" alt="Juppi" /><span className="spinner" /><p>Preparando sua próxima partida…</p></main>;
  if (bootError && !account) return <main className="boot-screen"><img src="/juppi.png" alt="Juppi" /><h1>Vamos reconectar?</h1><p className="alert error" role="alert">{bootError}</p><div className="flex flex-wrap justify-center gap-3"><button className="button primary" onClick={() => { setBootError(''); setReady(false); setAttempt((value) => value + 1); }}>Tentar novamente</button><button className="button secondary" onClick={() => setBootError('')}>Ir para o login</button></div></main>;
  if (!account) return <LoginScreen onLogin={(current) => { setAccount(current); setBootError(''); window.location.hash = ''; }} />;
  const admin = account.role === 'admin';
  const menu = admin ? adminMenu : ownerMenu;
  const page = hash === 'conta' || menu.some((item) => item.id === hash) ? hash : menu[0].id;
  return <div className="app-shell"><a href="#main-content" className="skip-link">Pular para o conteúdo</a>
    <aside className="sidebar"><a href="#inicio" className="brand"><img src="/juppi.png" alt="" /><span>juppi<span className="brand-dot">.</span></span></a><div className="workspace-label">{admin ? 'ADMINISTRAÇÃO JUPPI' : 'ÁREA DO GESTOR'}</div><nav aria-label="Menu principal">{menu.map((item) => <a href={`#${item.id}`} key={item.id} onClick={()=>{if(item.id==='operacao')setEditVenue(null);}} className={page === item.id ? 'active' : ''} aria-current={page === item.id ? 'page' : undefined}><Icon name={item.icon} /><span>{item.label}</span></a>)}</nav><div className="sidebar-note"><Icon name="court" size={30} /><strong>Conectando pessoas.<br />Movimentando o esporte.</strong><p>O jogo fica melhor quando todo mundo participa.</p></div><div className="sidebar-bottom"><span>Juppi · TCC</span><span>Ambiente de desenvolvimento</span></div></aside>
    <div className="workspace"><header className="topbar"><span className="topbar-context">{admin ? 'Painel da plataforma' : account.arenaName ?? 'Gestão de arenas'}</span><div className="topbar-user"><span className="avatar">{account.name[0]}</span><div><strong>{account.name}</strong><small>{admin ? 'Administrador' : account.role === 'athlete' ? 'Atleta' : 'Gestor de arenas'}</small></div><a href="#conta" className="icon-button" aria-label="Configurações" title="Configurações" aria-current={page==='conta'?'page':undefined}><Icon name="settings" /></a><button className="icon-button logout" aria-label="Sair da conta" title="Sair da conta" disabled={loggingOut} onClick={() => void logout()}><Icon name="logout" /></button></div></header>
      <main id="main-content" className="main-content" tabIndex={-1}>{logoutError && <p className="alert error" role="alert">{logoutError}</p>}{page === 'conta' ? <AccountScreen account={account} onChanged={name=>setAccount({...account,name})} theme={theme} onTheme={setTheme} /> : page === 'operacao' && !admin ? <OperationsScreen key={editVenue?.id??page} initial={editVenue?.arenaId?{kind:'quadras',title:`Quadras · ${editVenue.name.split(' · ')[0]}`,id:editVenue.arenaId,arenaId:editVenue.arenaId}:{kind:'arenas',title:'Arenas e operação'}}/> : admin && page === 'arenas' ? <OperationsScreen key={page} initial={{kind:'adminArenas',title:'Publicação de arenas'}}/> : admin && page === 'contas' ? <OperationsScreen key={page} initial={{kind:'adminOwners',title:'Aprovação de gestores'}}/> : admin && page === 'modalidades' ? <OperationsScreen key={page} initial={{kind:'adminModalities',title:'Modalidades da plataforma'}}/> : admin ? <AdminScreen key={page} page={page} revision={revision} onRefresh={refresh} /> : page === 'reservas' ? <BookingsScreen revision={revision} onRefresh={refresh} /> : page === 'espacos' ? <VenuesScreen revision={revision} onRefresh={refresh} onEdit={venue=>{setEditVenue(venue);window.location.hash='operacao';}} /> : <OverviewScreen revision={revision} onRefresh={refresh} />}</main><footer className="workspace-footer"><span>Juppi. O esporte conecta.</span><span>Ambiente acadêmico · {new Date().getFullYear()}</span></footer>
    </div>
  </div>;
}

function AccountScreen({ account, onChanged, theme, onTheme }: { account: AuthAccount; onChanged:(name:string)=>void; theme:'system'|'light'|'dark'; onTheme:(theme:'system'|'light'|'dark')=>void }) {
  const appearance=<section className="panel appearance-panel"><h2>Aparência</h2><label>Tema de cores<select value={theme} onChange={event=>onTheme(event.target.value as 'system'|'light'|'dark')}><option value="system">Automático do sistema</option><option value="light">Claro</option><option value="dark">Escuro</option></select></label></section>;
  if(account.role!=='admin')return <>{appearance}<ProfileEditor account={account} onChanged={onChanged}/><OperationsScreen initial={{kind:'perfil',title:'Gerenciar meu perfil'}}/></>;
  return <><div className="page-heading"><div><span className="eyebrow">MINHA CONTA</span><h1>Seu lugar no time<span className="orange">.</span></h1><p className="muted">Informações da conta conectada.</p></div></div>{appearance}<section className="panel account-panel"><span className="avatar large">{account.name[0]}</span><h2>{account.name}</h2><dl><div><dt>E-mail</dt><dd>{account.email}</dd></div><div><dt>Perfil de acesso</dt><dd>{account.role === 'admin' ? 'Administrador Juppi' : 'Gestor de arenas'}</dd></div>{account.arenaName && <div><dt>Arena</dt><dd>{account.arenaName}</dd></div>}</dl><p className="muted">Dados da conta conectada.</p></section></>;
}
export default App;
