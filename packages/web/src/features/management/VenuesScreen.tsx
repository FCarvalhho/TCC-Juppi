import { useState } from 'react';
import type { Venue } from '../../types/api';
import { CATEGORY_LABELS } from '../../types/api';
import { ResourceState } from '../../components/ResourceState';
import { Modal } from '../../components/Modal';
import { Icon } from '../../components/Icon';
import { money } from '../../lib/format';
import { useResource } from '../../lib/useResource';
import { managementService } from './managementService';

const load = (signal: AbortSignal) => managementService.venues(signal);
export function VenuesScreen({ revision, onRefresh }: { revision: number; onRefresh: () => void }) {
  const resource = useResource(load, `venues-${revision}`);
  const [selected, setSelected] = useState<Venue | null>(null);
  return <><div className="page-heading"><div><span className="eyebrow">MEUS ESPAÇOS</span><h1>O palco das boas partidas<span className="orange">.</span></h1><p className="muted">Mantenha as informações dos seus espaços atualizadas.</p></div></div>{resource.data ? <div className="venue-grid">{resource.data.map((venue) => <article className="venue-card" key={venue.id}><div className="venue-photo"><img src={venue.photos[0]} alt={`Espaço ilustrativo de ${CATEGORY_LABELS[venue.categories[0]]}`} /><span className={`badge ${venue.status}`}>{venue.status === 'active' ? 'Ativo' : 'Inativo'}</span></div><div className="venue-body"><div className="flex justify-between gap-3"><h2>{venue.name}</h2><span className="rating">{venue.reviewCount?'★ '+venue.rating.toFixed(1)+' · '+venue.reviewCount+' avaliações':'Sem avaliações'}</span></div><p className="location"><Icon name="pin" size={17} />{venue.neighborhood} · {venue.city}</p><div className="tags">{venue.categories.map((category) => <span key={category}>{CATEGORY_LABELS[category]}</span>)}</div><p className="amenities">{venue.amenities.join(' · ')}</p><div className="venue-footer"><p><strong>{money(venue.pricePerHour)}</strong><span className="muted"> / {venue.unit==='POR_SESSAO'?'sessão':'hora'}</span></p><button className="button secondary" onClick={() => setSelected(venue)}>Editar espaço</button></div></div></article>)}</div> : <ResourceState {...resource} onRetry={onRefresh} />}{resource.data?.length === 0 && <div className="empty-state">Nenhum espaço cadastrado.</div>}{selected && <EditVenue venue={selected} onClose={() => setSelected(null)} onSaved={() => { setSelected(null); onRefresh(); }} />}</>;
}
function EditVenue({ venue, onClose, onSaved }: { venue: Venue; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(venue.courtName ?? venue.name);
  const [price, setPrice] = useState(String(venue.pricePerHour));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return <Modal title="Editar espaço" onClose={onClose} busy={busy}><form onSubmit={async (event) => { event.preventDefault(); setBusy(true); setError(''); try { await managementService.updateVenue(venue.id, { name, pricePerHour: Number(price) }); onSaved(); } catch (err) { setError(err instanceof Error ? err.message : 'Falha ao salvar.'); } finally { setBusy(false); } }}><label>Nome do espaço<input required maxLength={50} value={name} onChange={(event) => setName(event.target.value)} /></label><label>Preço por {venue.unit==='POR_SESSAO'?'sessão':'hora'} (R$)<input required type="number" min="0.01" max="99999999.99" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} /></label><p className="muted">As alterações valem para as próximas seleções de horário. Reservas existentes mantêm o valor original.</p>{error && <p className="alert error" role="alert">{error}</p>}<div className="modal-actions"><button type="button" className="button secondary" disabled={busy} onClick={onClose}>Voltar</button><button className="button primary" disabled={busy}>{busy ? 'Salvando…' : 'Salvar alterações'}</button></div></form></Modal>;
}
