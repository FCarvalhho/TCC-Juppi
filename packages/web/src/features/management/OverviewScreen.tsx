import { useCallback, useState } from 'react';
import { Icon } from '../../components/Icon';
import { ResourceState } from '../../components/ResourceState';
import { useResource } from '../../lib/useResource';
import { money, today, dateLabel } from '../../lib/format';
import { managementService } from './managementService';
import { BookingTable } from './BookingTable';

export function OverviewScreen({ revision, onRefresh }: { revision: number; onRefresh: () => void }) {
  const [date, setDate] = useState(today());
  const load = useCallback((signal: AbortSignal) => managementService.dashboard(date, signal), [date]);
  const resource = useResource(load, `overview-${date}-${revision}`);
  if (!resource.data) return <ResourceState {...resource} onRetry={onRefresh} />;
  const { metrics, venues, bookings } = resource.data;
  return <><div className="page-heading"><div><span className="eyebrow">VISÃO GERAL</span><h1>Sua arena, em movimento<span className="orange">.</span></h1><p className="muted">Tudo pronto para mais um dia de boas partidas.</p></div><label className="date-control"><span>Agenda do dia</span><input type="date" value={date} required onChange={(event) => { if (event.target.value) setDate(event.target.value); }} /></label></div>
    <section className="welcome-banner"><div><span className="eyebrow light">DENTRO E FORA DAS QUADRAS</span><h2>Mais tempo para o que importa.<br />O esporte cuida do resto.</h2><p>Acompanhe suas reservas e mantenha seus espaços preparados.</p><a className="button white" href="#espacos">Ver meus espaços</a></div><div className="banner-court" aria-hidden="true"><span /><i /></div></section>
    <section className="metrics" aria-label={`Resumo de ${dateLabel(date)}`}>
      {[{ label: 'Reservas confirmadas', value: metrics.confirmed, detail: 'Partidas na agenda', icon: 'calendar' as const }, { label: 'Horas reservadas', value: `${metrics.reservedHours}h`, detail: 'Tempo de quadra', icon: 'clock' as const }, { label: 'Valor das reservas', value: money(metrics.bookedValue), detail: 'Valores das reservas', icon: 'court' as const }, { label: 'Espaços cadastrados', value: venues.length, detail: 'Seu portfólio de arenas', icon: 'check' as const }].map((metric) => <article className="metric" key={metric.label}><div className="metric-label">{metric.label}<span className="metric-icon"><Icon name={metric.icon} /></span></div><strong>{metric.value}</strong><p>{metric.detail}</p></article>)}
    </section>
    <section className="panel"><div className="section-heading"><div><h2>Agenda de {dateLabel(date)}</h2><p className="muted">As partidas do dia, em um só lugar.</p></div><a className="text-button" href="#reservas">Ver todas as reservas</a></div><BookingTable bookings={bookings} onChange={onRefresh} /></section>
    <div className="bottom-grid"><section className="panel quick-guide"><span className="eyebrow">JOGUE JUNTO</span><h2>Uma boa experiência<br />começa antes da partida.</h2><p className="muted">Confira seus espaços e mantenha nomes e valores atualizados para os atletas.</p><a href="#operacao" className="button secondary">Arenas e operação</a></section><section className="panel"><div className="section-heading"><h2>Seus espaços</h2><span className="count">{venues.length}</span></div><div className="overview-spaces-scroll">{venues.map((venue) => <div className="compact-venue" key={venue.id}><img src={venue.photos[0]} alt="" /><div><strong>{venue.name}</strong><p className="muted">{venue.neighborhood} · {venue.city}</p></div><span className={`badge ${venue.status}`}>{venue.status === 'active' ? 'Ativo' : 'Inativo'}</span></div>)}</div></section></div>
  </>;
}
