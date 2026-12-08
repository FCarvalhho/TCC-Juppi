import { useEffect, useRef, useState } from 'react';
import { Modal } from '../../components/Modal';
import { Icon } from '../../components/Icon';
import { ContractForm } from '../live/ContractForm';
import { useWorkspace, type Page, type Row } from '../live/useWorkspace';
import { detailEntries, heading, links } from '../live/view';
import './operations.css';
import { CatalogPhotoControl } from './CatalogPhotoControl';

export function OperationsScreen({initial,initialBooking}:{initial:Page;initialBooking?:{quadraId:string;esporteId?:number}}) {
  const w = useWorkspace(initial,()=>window.location.reload());
  const bookingOpened=useRef(false);
  useEffect(()=>{if(!initialBooking||!w.ready||!w.owner||w.busy||bookingOpened.current)return;bookingOpened.current=true;w.chooseAction({id:'registrar',label:'Agendar reserva presencial',schema:'RegistroPresencialRequest',params:{arena:initial.id!},initial:{modoInicio:'AGENDADO',quantidadeHoras:1,quadraId:initialBooking.quadraId,...(initialBooking.esporteId?{esporteId:initialBooking.esporteId}:{})}});},[w,initial,initialBooking]);
  const [dirty,setDirty]=useState(false);
  const [modalitySearch,setModalitySearch]=useState('');
  function closeForm(){if(!w.busy&&(!dirty||window.confirm('Descartar as alterações não salvas?'))){setDirty(false);w.closeAction();}}
  useEffect(()=>{if(!dirty||!w.action)return;const prevent=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue='';};window.addEventListener('beforeunload',prevent);return()=>window.removeEventListener('beforeunload',prevent);},[dirty,w.action]);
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
    {['adminModalities','arenaModalities'].includes(w.page.kind)&&<form className="operations-toolbar" onSubmit={event=>{event.preventDefault();w.navigate({...w.page,query:{nome:modalitySearch.trim(),pagina:0}});}}><label className="search-field"><Icon name="search"/><input aria-label="Buscar modalidade pelo nome" placeholder="Buscar modalidade pelo nome" maxLength={50} value={modalitySearch} onChange={event=>setModalitySearch(event.target.value)}/></label><button className="button secondary" type="submit">Buscar</button></form>}
    {!w.action && w.error && <p className="alert error" role="alert">{w.error}</p>}
    {w.notice && <p className="alert" role="status">{w.notice}</p>}
    {w.ready && !w.profile && <button className="button primary" onClick={() => window.location.reload()}>Voltar para entrar</button>}
    {w.busy && !w.action && <p role="status">Carregando informações…</p>}
    {w.result && <section className="panel operations-card"><h2>Detalhes da solicitação</h2><OperationDetails row={w.result}/></section>}
    <div className="operations-grid">{w.rows.filter(row=>row.perfil!=='ATLETA').map((row,index) => <article className="panel operations-card" key={String(row.id ?? row.usuarioId ?? index)}>
      <h2>{heading(row)}</h2><OperationDetails row={row}/>
      {w.owner && (w.page.kind==='arenas'||w.page.kind==='quadras') && !!row.id && <CatalogPhotoControl kind={w.page.kind==='arenas'?'arena':'court'} id={String(row.id)} hasPhoto={!!row.fotoUrl} onChange={w.refresh} />}
      <div className="operations-actions">{links(w.page,row).map(page => <button key={page.kind} className="button secondary" disabled={w.busy} onClick={() => go(page)}>{page.kind === 'quadras' ? 'Quadras e horários' : page.kind === 'arenaModalities' ? 'Modalidades da arena' : page.kind === 'arenaBookings' ? 'Reservas e recebimentos' : 'Avaliações'}</button>)}
        {w.actions(row).filter(action => !['removerFoto'].includes(action.id)).map(action => <button key={action.id} className={'button '+(action.destructive?'destructive':'secondary')} disabled={w.busy} onClick={() => w.chooseAction(action)}>{action.label}</button>)}
      </div>
    </article>)}</div>
    {w.ready && w.profile && !w.busy && !w.rows.length && <section className="panel operations-card"><h2>Nenhum registro nesta página</h2><p className="muted">Use as ações acima para começar ou consulte a página anterior.</p></section>}
    {['arenaBookings','adminOwners','adminArenas','adminModalities','arenaModalities','ratings','courtRatings'].includes(w.page.kind) && <div className="operations-toolbar"><button className="button secondary" disabled={w.busy || !Number(w.page.query?.pagina ?? 0)} onClick={() => w.navigate({...w.page,query:{...w.page.query,pagina:Number(w.page.query?.pagina ?? 0)-1}})}>Anterior</button><span>Página {Number(w.page.query?.pagina ?? 0)+1}</span><button className="button secondary" disabled={w.busy || w.hasNext!==true} onClick={() => w.navigate({...w.page,query:{...w.page.query,pagina:Number(w.page.query?.pagina ?? 0)+1}})}>Próxima</button></div>}
    {w.hasNext===null && <p role="status">Não foi possível conferir a próxima página. Use Atualizar para tentar novamente.</p>}
    {w.action && <Modal title={w.action.label} busy={w.busy} onClose={closeForm}>
      {w.action.message && <p className="muted">{w.action.message}</p>}
      {w.action.destructive && <p className="alert error">Confira os dados. Esta ação altera o registro selecionado.</p>}
      {w.error && <p className="alert error" role="alert">{w.error}</p>}
      <ContractForm key={w.action.id+JSON.stringify(w.action.initial)} schema={w.schemaFor(w.action)} initial={w.action.initial} fields={w.fields} courtUnits={w.courtUnits} options={options} busy={w.busy} onDirtyChange={setDirty} submitLabel={w.action.id==='definirHorarios'?'Concluir e Fechar':w.action.destructive?'Confirmar ação':w.action.label} onSubmit={value => void w.submit(value)}/>
    </Modal>}
  </section>;
}

export function OperationDetails({row}:{row:Row}) {
  return <><dl className="operations-details">{detailEntries(row).map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    {Object.entries(row).filter(([key,value]) => !key.endsWith('Ids') && value && typeof value === 'object').map(([key,value]) => <div className="operations-nested" key={key}>{(Array.isArray(value)?value:[value]).map((item,index) => item && typeof item === 'object' ? <OperationDetails key={index} row={item as Row}/> : null)}</div>)}
  </>;
}
