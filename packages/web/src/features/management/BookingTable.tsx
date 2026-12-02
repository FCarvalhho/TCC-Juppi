import { useState } from 'react';
import type { Booking } from '../../types/api';
import { CATEGORY_LABELS } from '../../types/api';
import { money, dateLabel } from '../../lib/format';
import { Modal } from '../../components/Modal';
import { managementService } from './managementService';

export function BookingTable({ bookings, onChange, showDate = false }: { bookings: Booking[]; onChange: () => void; showDate?: boolean }) {
  const [selected, setSelected] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!bookings.length) return <div className="empty-state"><strong>A agenda está livre por aqui.</strong><p>As reservas aparecerão assim que forem realizadas.</p></div>;
  return <><div className="table-scroll"><table><thead><tr><th>Horário{showDate && ' / data'}</th><th>Atleta</th><th>Espaço</th><th>Valor</th><th>Status</th><th><span className="sr-only">Ações</span></th></tr></thead><tbody>
    {bookings.map((booking) => <tr key={booking.id}><td><strong>{booking.time}</strong><small>{showDate ? dateLabel(booking.date) : `${booking.durationHours}h de jogo`}</small></td><td><div className="person"><span className="avatar small">{booking.contactName[0]}</span><span>{booking.contactName}<small>{booking.contactEmail}</small></span></div></td><td>{booking.venueName}<small>{CATEGORY_LABELS[booking.sport]}</small></td><td className="numeric">{money(booking.total)}</td><td><span className={`badge ${booking.status}`}>{booking.statusLabel ?? (booking.status === 'confirmed' ? 'Confirmada' : booking.status === 'cancelled' ? 'Cancelada' : 'Pendente')}</span></td><td>{booking.status === 'confirmed' && <button className="text-button danger" onClick={() => { setSelected(booking); setError(''); }} aria-label={`Cancelar reserva de ${booking.contactName} às ${booking.time}`}>Cancelar</button>}</td></tr>)}
  </tbody></table></div>
    {selected && <Modal title="Cancelar esta reserva?" onClose={() => setSelected(null)} busy={busy}><p>{selected.venueName} · {dateLabel(selected.date)} às {selected.time}.</p><p className="muted">O cancelamento será enviado ao serviço. Reservas online seguem as condições de reembolso ou remarcação informadas ao atleta.</p>{error && <p className="alert error" role="alert">{error}</p>}<div className="modal-actions"><button className="button secondary" onClick={() => setSelected(null)} disabled={busy}>Manter reserva</button><button className="button destructive" disabled={busy} onClick={async () => { setBusy(true); try { await managementService.cancel(selected.id); setSelected(null); onChange(); } catch (err) { setError(err instanceof Error ? err.message : 'Falha ao cancelar.'); } finally { setBusy(false); } }}>{busy ? 'Cancelando…' : 'Confirmar cancelamento'}</button></div></Modal>}
  </>;
}
