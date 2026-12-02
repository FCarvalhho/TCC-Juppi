import { useState } from 'react';
import { Modal } from '../../components/Modal';
import { ContractForm } from '../live/ContractForm';
import { useWorkspace, type Page, type Row } from '../live/useWorkspace';
import { detailEntries, heading, links } from '../live/view';
import './operations.css';

export function OperationsScreen({ initial }: { initial: Page }) {
  const w = useWorkspace(initial,()=>window.location.reload());
  const [trail, setTrail] = useState<Page[]>([]);
  const go = (page: Page) => { setTrail([...trail, w.page]); w.navigate(page); };
  const options = { esporteId: w.sports, esporteIds: w.sports, quadraId: w.courts, beneficioId: w.benefits,
    diaDaSemana: ['Domingo','Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado'].map((label, value) => ({label,value})) };
  return <section className="operations">
    <div className="page-heading"><div><span className="eyebrow">{w.admin ? 'ADMINISTRAÇÃO JUPPI' : 'GESTÃO DO SEU ESPAÇO'}</span><h1>{w.page.title}<span className="orange">.</span></h1><p className="muted">Informações atualizadas e ações para cuidar de cada etapa.</p></div></div>
    <div className="operations-toolbar">
      {!!trail.length && <button className="button secondary" disabled={w.busy} onClick={() => { const previous = trail.at(-1)!; setTrail(trail.slice(0,-1)); w.navigate(previous); }}>← Voltar</button>}
      {w.topActions().filter(action => !['adicionarAtleta','buscar'].includes(action.id)).map(action => <button className="button primary" key={action.id} disabled={w.busy} onClick={() => w.chooseAction(action)}>{action.label}</button>)}
      <button className="button secondary" disabled={w.busy} onClick={w.refresh}>Atualizar</button>
    </div>
    {!w.action && w.error && <p className="alert error" role="alert">{w.error}</p>}
    {w.notice && <p className="alert" role="status">{w.notice}</p>}
    {w.ready && !w.profile && <button className="button primary" onClick={() => window.location.reload()}>Voltar para entrar</button>}
    {w.busy && !w.action && <p role="status">Carregando informações…</p>}
    {w.result && <section className="panel operations-card"><h2>Detalhes da solicitação</h2><OperationDetails row={w.result}/></section>}
    <div className="operations-grid">{w.rows.filter(row=>row.perfil!=='ATLETA').map((row,index) => <article className="panel operations-card" key={String(row.id ?? row.usuarioId ?? index)}>
      <h2>{heading(row)}</h2><OperationDetails row={row}/>
      <div className="operations-actions">{links(w.page,row).map(page => <button key={page.kind} className="button secondary" disabled={w.busy} onClick={() => go(page)}>{page.kind === 'quadras' ? 'Quadras e horários' : page.kind === 'arenaBookings' ? 'Reservas e recebimentos' : 'Avaliações'}</button>)}
        {w.actions(row).filter(action => !['removerFoto'].includes(action.id)).map(action => <button key={action.id} className={'button '+(action.destructive?'destructive':'secondary')} disabled={w.busy} onClick={() => w.chooseAction(action)}>{action.label}</button>)}
      </div>
    </article>)}</div>
    {w.ready && w.profile && !w.busy && !w.rows.length && <section className="panel operations-card"><h2>Nenhum registro nesta página</h2><p className="muted">Use as ações acima para começar ou consulte a página anterior.</p></section>}
    {['arenaBookings','adminOwners','adminArenas','ratings','courtRatings'].includes(w.page.kind) && <div className="operations-toolbar"><button className="button secondary" disabled={w.busy || !Number(w.page.query?.pagina ?? 0)} onClick={() => w.navigate({...w.page,query:{...w.page.query,pagina:Number(w.page.query?.pagina ?? 0)-1}})}>Anterior</button><span>Página {Number(w.page.query?.pagina ?? 0)+1}</span><button className="button secondary" disabled={w.busy || w.rows.length<=(w.page.kind==='ratings'?1:0)} onClick={() => w.navigate({...w.page,query:{...w.page.query,pagina:Number(w.page.query?.pagina ?? 0)+1}})}>Próxima</button></div>}
    {w.action && <Modal title={w.action.label} busy={w.busy} onClose={() => w.setAction(null)}>
      {w.action.message && <p className="muted">{w.action.message}</p>}
      {w.action.destructive && <p className="alert error">Confira os dados. Esta ação altera o registro selecionado.</p>}
      {w.error && <p className="alert error" role="alert">{w.error}</p>}
      <ContractForm key={w.action.id+JSON.stringify(w.action.initial)} schema={w.schemaFor(w.action)} initial={w.action.initial} fields={w.fields} courtUnits={w.courtUnits} options={options} busy={w.busy} submitLabel={w.action.destructive?'Confirmar ação':w.action.label} onSubmit={value => void w.submit(value)}/>
    </Modal>}
  </section>;
}

export function OperationDetails({row}:{row:Row}) {
  return <><dl className="operations-details">{detailEntries(row).map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    {Object.entries(row).filter(([key,value]) => !key.endsWith('Ids') && value && typeof value === 'object').map(([key,value]) => <div className="operations-nested" key={key}>{(Array.isArray(value)?value:[value]).map((item,index) => item && typeof item === 'object' ? <OperationDetails key={index} row={item as Row}/> : null)}</div>)}
  </>;
}
