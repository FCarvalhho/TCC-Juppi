import { useState } from 'react';
import type { Booking } from '../../types/api';
import { dateLabel } from '../../lib/format';
import { Modal } from '../../components/Modal';
import { managementService } from './managementService';

export function CancelBookingModal({ booking, onClose, onCancelled }: { booking: Booking; onClose: () => void; onCancelled: () => void }) {
  const [reason, setReason] = useState('');
  const [percent, setPercent] = useState('');
  const [weeks, setWeeks] = useState('4');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [referenceTime, setReferenceTime] = useState(() => Date.now());
  const start = Date.parse(booking.startsAt ?? '');
  const benefitRequired = booking.modality !== 'PRESENCIAL' && (!Number.isFinite(start) || start - referenceTime <= 6 * 60 * 60 * 1000);

  async function confirm() {
    const currentTime = Date.now();
    if (booking.modality !== 'PRESENCIAL' && !benefitRequired && start - currentTime <= 6 * 60 * 60 * 1000) { setReferenceTime(currentTime); setError('Agora faltam até 6 horas para o início. Informe o benefício antes de cancelar.'); return; }
    const motivo = reason.trim();
    const value = Number(percent.replace(',', '.'));
    const validity = Number(weeks);
    if (!motivo || motivo.length > 1000) { setError('Informe um motivo de até 1.000 caracteres.'); return; }
    if (benefitRequired && (!/^\d+(?:[,.]\d{1,2})?$/.test(percent) || value < 25 || value > 100)) { setError('Informe um benefício de 25% a 100%, com até duas casas decimais.'); return; }
    if (benefitRequired && (!Number.isInteger(validity) || validity < 1 || validity > 4)) { setError('A validade deve ser de 1 a 4 semanas.'); return; }
    setBusy(true); setError('');
    try {
      await managementService.cancel(booking.id, { motivo, ...(benefitRequired ? { percentualBeneficio: value, validadeSemanas: validity } : {}) });
      onCancelled();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Falha ao cancelar.'); }
    finally { setBusy(false); }
  }

  return <Modal title="Cancelar esta reserva?" onClose={onClose} busy={busy}>
    <p>{booking.venueName} · {dateLabel(booking.date)} às {booking.time}.</p>
    <label>Motivo do cancelamento<textarea value={reason} onChange={event => setReason(event.target.value)} maxLength={1000} rows={3} disabled={busy} /></label>
    {benefitRequired && <><p className="muted">Como faltam até 6 horas para a reserva, informe o desconto que o atleta poderá usar nesta arena.</p>
      <label>Benefício para o atleta (%)<input type="text" inputMode="decimal" value={percent} onChange={event => setPercent(event.target.value)} placeholder="25 a 100" disabled={busy} /></label>
      <label>Validade (semanas)<input type="number" min={1} max={4} step={1} value={weeks} onChange={event => setWeeks(event.target.value)} disabled={busy} /></label></>}
    {!benefitRequired && booking.modality !== 'PRESENCIAL' && <p className="muted">Como faltam mais de 6 horas, este cancelamento não gera benefício. O atleta poderá escolher reembolso ou remarcação.</p>}
    {!!error && <p className="alert error" role="alert">{error}</p>}
    <div className="modal-actions"><button className="button secondary" disabled={busy} onClick={onClose}>Manter reserva</button><button className="button destructive" disabled={busy} onClick={() => void confirm()}>{busy ? 'Cancelando…' : 'Confirmar cancelamento'}</button></div>
  </Modal>;
}
