import { useState } from 'react';
import type { Venue } from '../../types/api';
import { useResource } from '../../lib/useResource';
import { ResourceState } from '../../components/ResourceState';
import { Modal } from '../../components/Modal';
import { Icon } from '../../components/Icon';
import { adminService } from './adminService';

const roleLabel = { athlete: 'Atleta', owner: 'Gestor', admin: 'Administrador' };
export function AdminScreen({ page, revision, onRefresh }: { page: string; revision: number; onRefresh: () => void }) {
  const resource = useResource(adminService.dashboard, `admin-${revision}`);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Venue | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!resource.data) return <ResourceState {...resource} onRetry={onRefresh} />;
  const { metrics, venues, accounts, unavailable } = resource.data;
  const showVenues = page !== 'contas';
  const showAccounts = page !== 'arenas';
  const title = page === 'arenas' ? 'Cada arena, uma possibilidade.' : page === 'contas' ? 'Quem faz o esporte acontecer.' : 'Uma visão de toda a Juppi.';
  const matches = (value: string) => value.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR'));
  return <><div className="page-heading"><div><span className="eyebrow">ADMINISTRAÇÃO JUPPI</span><h1>{title}</h1><p className="muted">Acompanhe os espaços e as contas da plataforma.</p></div><span className="admin-label">Acesso administrativo</span></div>
    {page === 'inicio' && <section className="metrics" aria-label="Indicadores da plataforma">{[{ label: 'Arenas cadastradas', value: metrics.venues }, { label: 'Arenas ativas', value: metrics.activeVenues }, { label: 'Proprietários cadastrados', value: metrics.accounts }, { label: 'Reservas confirmadas', value: '—' }].map((metric) => <article key={metric.label} className="metric"><div className="metric-label">{metric.label}</div><strong>{metric.value??'—'}</strong><p>Dados disponibilizados pela API</p></article>)}</section>}
    <div className="admin-search"><label className="search-field"><Icon name="search" /><input aria-label="Buscar arenas ou contas" placeholder="Buscar arenas ou contas" value={query} onChange={(event) => setQuery(event.target.value)} /></label></div>
    {showVenues&&unavailable?.arenas&&<section className="panel"><p className="alert error" role="alert">Não foi possível carregar as arenas. Os demais dados continuam disponíveis.</p><button className="button secondary" onClick={onRefresh}>Tentar novamente</button></section>}
    {showAccounts&&unavailable?.owners&&<section className="panel"><p className="alert error" role="alert">Não foi possível carregar os gestores. Os demais dados continuam disponíveis.</p><button className="button secondary" onClick={onRefresh}>Tentar novamente</button></section>}
    {showVenues && !unavailable?.arenas && <section className="panel"><div className="section-heading"><div><h2>Arenas da plataforma</h2><p className="muted">Acompanhe a aprovação dos espaços. A publicação também depende de gestor aprovado e horários configurados.</p></div><span className="count">{venues.length}</span></div><div className="table-scroll"><table><thead><tr><th>Espaço</th><th>Cidade</th><th>Preço / hora</th><th>Status</th><th>Ação</th></tr></thead><tbody>{venues.filter((venue) => matches(`${venue.name} ${venue.city}`)).map((venue) => <tr key={venue.id}><td><div className="person"><img className="table-photo" src={venue.photos[0]} alt="" /><strong>{venue.name}</strong></div></td><td>{venue.city}<small>{venue.neighborhood}</small></td><td>—</td><td><span className={`badge ${venue.status}`}>{venue.status === 'active' ? 'Publicada' : 'Não publicada'}</span></td><td><button className={`text-button ${venue.status === 'active' ? 'danger' : ''}`} onClick={() => { setSelected(venue); setError(''); }}>{venue.status === 'active' ? 'Rejeitar publicação' : 'Aprovar publicação'}</button></td></tr>)}</tbody></table>{!venues.some((venue) => matches(`${venue.name} ${venue.city}`)) && <div className="empty-state">Nenhuma arena encontrada.</div>}</div></section>}
    {showAccounts && !unavailable?.owners && <section className="panel"><div className="section-heading"><div><h2>Proprietários cadastrados</h2><p className="muted">Perfis de acesso da plataforma.</p></div><span className="count">{accounts.length}</span></div><div className="table-scroll"><table><thead><tr><th>Nome</th><th>E-mail</th><th>Perfil</th></tr></thead><tbody>{accounts.filter((account) => matches(`${account.name} ${account.email}`)).map((account) => <tr key={account.id}><td><div className="person"><span className="avatar small">{account.name[0]}</span><strong>{account.name}</strong></div></td><td>{account.email}</td><td><span className={`badge ${account.role}`}>{roleLabel[account.role]}</span></td></tr>)}</tbody></table>{!accounts.some((account) => matches(`${account.name} ${account.email}`)) && <div className="empty-state">Nenhuma conta encontrada.</div>}</div></section>}
    {selected && <Modal title={selected.status === 'active' ? 'Rejeitar a publicação?' : 'Aprovar a publicação?'} busy={busy} onClose={() => setSelected(null)}><p><strong>{selected.name}</strong></p><p className="muted">{selected.status === 'active' ? 'A publicação será rejeitada. As reservas existentes seguem as regras do serviço.' : 'A publicação será aprovada se os requisitos do serviço estiverem atendidos.'}</p>{error && <p className="alert error" role="alert">{error}</p>}<div className="modal-actions"><button className="button secondary" disabled={busy} onClick={() => setSelected(null)}>Voltar</button><button className={`button ${selected.status === 'active' ? 'destructive' : 'primary'}`} disabled={busy} onClick={async () => { setBusy(true); try { await adminService.setVenueStatus(selected.id, selected.status === 'active' ? 'inactive' : 'active'); setSelected(null); onRefresh(); } catch (err) { setError(err instanceof Error ? err.message : 'Não foi possível atualizar.'); } finally { setBusy(false); } }}>{busy ? 'Atualizando…' : 'Confirmar alteração'}</button></div></Modal>}
  </>;
}
