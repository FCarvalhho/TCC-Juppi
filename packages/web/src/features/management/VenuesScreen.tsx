import type { Venue } from '../../types/api';
import { CATEGORY_LABELS } from '../../types/api';
import { ResourceState } from '../../components/ResourceState';
import { Icon } from '../../components/Icon';
import { money } from '../../lib/format';
import { useResource } from '../../lib/useResource';
import { managementService } from './managementService';

const load = (signal: AbortSignal) => managementService.venues(signal);
export function VenuesScreen({ revision, onRefresh, onEdit }: { revision: number; onRefresh: () => void; onEdit: (venue: Venue) => void }) {
  const resource = useResource(load, `venues-${revision}`);
  return <><div className="page-heading"><div><span className="eyebrow">MEUS ESPAÇOS</span><h1>O palco das boas partidas<span className="orange">.</span></h1><p className="muted">Mantenha as informações dos seus espaços atualizadas.</p></div></div>{resource.data ? <div className="venue-grid">{resource.data.map((venue) => <article className="venue-card" key={venue.id}><div className="venue-photo"><img src={venue.photos[0]} alt={`Espaço ilustrativo de ${CATEGORY_LABELS[venue.categories[0]]}`} /><span className={`badge ${venue.status}`}>{venue.status === 'active' ? 'Ativo' : 'Inativo'}</span></div><div className="venue-body"><div className="flex justify-between gap-3"><h2>{venue.name}</h2><span className="rating">{venue.reputationUnavailable?'Avaliações indisponíveis':venue.reviewCount?'★ '+venue.rating.toFixed(1)+' · '+venue.reviewCount+' avaliações':'Sem avaliações'}</span></div><p className="location"><Icon name="pin" size={17} />{venue.neighborhood} · {venue.city}</p><div className="tags">{venue.categories.map((category) => <span key={category}>{CATEGORY_LABELS[category]}</span>)}</div><p className="amenities">{venue.amenities.join(' · ')}</p><div className="venue-footer"><p><strong>{money(venue.pricePerHour)}</strong><span className="muted"> / {venue.unit==='POR_SESSAO'?'sessão':'hora'}</span></p><button className="button secondary" onClick={() => onEdit(venue)}>Editar espaço</button></div></div></article>)}</div> : <ResourceState {...resource} onRetry={onRefresh} />}{resource.data?.length === 0 && <div className="empty-state">Nenhum espaço cadastrado.</div>}</>;
}
