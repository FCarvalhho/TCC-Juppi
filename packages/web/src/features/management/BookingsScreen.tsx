import { useState } from 'react';
import type { Booking } from '../../types/api';
import { CATEGORY_LABELS } from '../../types/api';
import { money } from '../../lib/format';
import { ResourceState } from '../../components/ResourceState';
import { Icon } from '../../components/Icon';
import { Modal } from '../../components/Modal';
import { useResource } from '../../lib/useResource';
import { managementService } from './managementService';

const days=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
function key(year:number,month:number,day:number){return year+'-'+String(month+1).padStart(2,'0')+'-'+String(day).padStart(2,'0');}
export function BookingsScreen({revision,onRefresh}:{revision:number;onRefresh:()=>void}){
  const resource=useResource(managementService.bookings,'bookings-'+revision);
  const today=new Date();
  const [query,setQuery]=useState('');
  const [status,setStatus]=useState('all');
  const [offset,setOffset]=useState(0);
  const [selectedDate,setSelectedDate]=useState(key(today.getFullYear(),today.getMonth(),today.getDate()));
  const [cancelTarget,setCancelTarget]=useState<Booking|null>(null);
  const [cancelBusy,setCancelBusy]=useState(false);
  const [cancelError,setCancelError]=useState('');
  const month=new Date(today.getFullYear(),today.getMonth()+offset,1);
  const year=month.getFullYear(),monthIndex=month.getMonth();
  const cells=[...Array(month.getDay()).fill(0),...Array.from({length:new Date(year,monthIndex+1,0).getDate()},(_,i)=>i+1)];
  const bookings=(resource.data??[]).filter(item=>(status==='all'||item.status===status)&&`${item.contactName} ${item.venueName}`.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR')));
  const dayBookings=bookings.filter(item=>item.date===selectedDate).sort((a,b)=>a.time.localeCompare(b.time));
  function changeMonth(delta:number){const next=new Date(year,monthIndex+delta,1);setOffset(value=>value+delta);setSelectedDate(key(next.getFullYear(),next.getMonth(),1));}
  async function cancel(){if(!cancelTarget||cancelBusy)return;setCancelBusy(true);setCancelError('');try{await managementService.cancel(cancelTarget.id);setCancelTarget(null);onRefresh();}catch(error){setCancelError(error instanceof Error?error.message:'Falha ao cancelar.');}finally{setCancelBusy(false);}}
  return <><div className="page-heading"><div><span className="eyebrow">SUA AGENDA</span><h1>Cada partida, organizada<span className="orange">.</span></h1><p className="muted">Consulte e acompanhe as reservas dos seus espaços.</p></div></div>
    <section className="panel"><div className="filters"><label className="search-field"><Icon name="search"/><input aria-label="Buscar espaço" placeholder="Buscar espaço" value={query} onChange={event=>setQuery(event.target.value)}/></label><label><span className="sr-only">Status da reserva</span><select value={status} onChange={event=>setStatus(event.target.value)}><option value="all">Todos os status</option><option value="confirmed">Confirmadas</option><option value="cancelled">Canceladas</option></select></label>{(query||status!=='all')&&<button className="text-button" onClick={()=>{setQuery('');setStatus('all');}}>Limpar filtros</button>}</div>
      <div className="booking-calendar"><div className="booking-calendar-heading"><button type="button" aria-label="Mês anterior" disabled={offset===0} onClick={()=>changeMonth(-1)}>‹</button><h2>{new Intl.DateTimeFormat('pt-BR',{month:'long',year:'numeric'}).format(month)}</h2><button type="button" aria-label="Próximo mês" disabled={offset===3} onClick={()=>changeMonth(1)}>›</button></div>
        <div className="booking-calendar-grid">{days.map(day=><span className="booking-weekday" key={day}>{day}</span>)}{cells.map((day,index)=>day?<button type="button" key={index} aria-label={key(year,monthIndex,day)} aria-pressed={selectedDate===key(year,monthIndex,day)} className={'booking-day'+(selectedDate===key(year,monthIndex,day)?' selected':'')} onClick={()=>setSelectedDate(key(year,monthIndex,day))}><span>{day}</span>{bookings.some(item=>item.date===key(year,monthIndex,day))&&<i aria-hidden="true"/>}</button>:<span key={index} className="booking-day blank"/>)}</div>
      </div>
      {resource.data?<div className="booking-timeline"><h2>Agenda de {selectedDate.split('-').reverse().join('/')}</h2><p className="muted">Selecione um dia no calendário para ver os horários.</p>{Array.from({length:24},(_,hour)=>{const atHour=dayBookings.filter(item=>Number(item.time.slice(0,2))===hour);return <div className="booking-hour" key={hour}><time>{String(hour).padStart(2,'0')}:00</time><div className="booking-hour-events">{atHour.length?atHour.map(item=><article className="booking-event" key={item.id}><div><strong>{item.time} · {item.venueName}</strong><small>{CATEGORY_LABELS[item.sport]} · {item.durationHours}h · {item.contactName}</small></div><div className="booking-event-meta"><strong>{money(item.total)}</strong><span className={'badge '+item.status}>{item.statusLabel??(item.status==='confirmed'?'Confirmada':item.status==='cancelled'?'Cancelada':'Pendente')}</span>{item.receiptStatus&&<small>Recebimento: {item.receiptStatus}{item.receivedAmount!=null?' · '+money(item.receivedAmount):''}</small>}{item.status==='confirmed'&&<button className="text-button danger" aria-label={'Cancelar reserva de '+item.contactName+' às '+item.time} onClick={()=>{setCancelTarget(item);setCancelError('');}}>Cancelar</button>}</div></article>):<span className="muted">—</span>}</div></div>;})}{!dayBookings.length&&<p className="booking-empty muted">Nenhuma reserva neste dia com os filtros atuais.</p>}</div>:<ResourceState {...resource} onRetry={onRefresh}/>}</section>
    {cancelTarget&&<Modal title="Cancelar esta reserva?" onClose={()=>setCancelTarget(null)} busy={cancelBusy}><p>{cancelTarget.venueName} · {selectedDate.split('-').reverse().join('/')} às {cancelTarget.time}.</p><p className="muted">O cancelamento seguirá as condições da reserva.</p>{cancelError&&<p className="alert error" role="alert">{cancelError}</p>}<div className="modal-actions"><button className="button secondary" disabled={cancelBusy} onClick={()=>setCancelTarget(null)}>Manter reserva</button><button className="button destructive" disabled={cancelBusy} onClick={()=>void cancel()}>{cancelBusy?'Cancelando…':'Confirmar cancelamento'}</button></div></Modal>}
  </>;
}
