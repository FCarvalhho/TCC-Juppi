import { lazy, Suspense, useMemo, useState } from 'react';
import { api } from './api';
import type { EnderecoGeocodificadoResponse } from './contracts';
import type { Row } from './useWorkspace';
import type { MapChoice } from './AddressMap';

const AddressMap = lazy(() => import('./AddressMap').then(module => ({ default: module.AddressMap })));
type Mode = 'address' | 'cep' | 'map';
type Result = { mode: Mode; source: string; items: EnderecoGeocodificadoResponse[] };
type Pending = { point: MapChoice; mode: Mode; source: string; timezone?: string };

export function AddressPicker({ value, onChange, onPendingChange, disabled }: {
  value: Row;
  onChange: (value: Row) => void;
  onPendingChange: (pending: boolean) => void;
  disabled: boolean;
}) {
  const [mode, setMode] = useState<Mode>('address');
  const [cep, setCep] = useState('');
  const [results, setResults] = useState<Result>({ mode: 'address', source: '', items: [] });
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const address = [value.endereco, value.bairro, value.cidade, value.estado].filter(Boolean).join(', ');
  const postal = cep.replace(/\D/g, '');
  const source = mode === 'cep' ? postal : address;
  const matching = results.mode === mode && results.source === source;
  const visiblePending = pending?.source === source && pending.mode === mode ? pending : null;
  const choices: MapChoice[] = useMemo(() => matching ? results.items
    .filter(item => Number.isFinite(item.latitude) && Number.isFinite(item.longitude))
    .map(item => ({ latitude: item.latitude!, longitude: item.longitude!, label: item.enderecoFormatado ?? 'Endereço encontrado' })) : [], [matching, results]);
  const confirmed = useMemo(() => Number.isFinite(value.latitude) && Number.isFinite(value.longitude)
    ? { latitude: Number(value.latitude), longitude: Number(value.longitude), label: 'Localização confirmada' }
    : undefined, [value.latitude, value.longitude]);
  const selected = visiblePending?.point ?? (matching && choices.length ? undefined : confirmed);

  function changeMode(next: Mode) {
    setMode(next);
    setPending(null);
    onPendingChange(false);
    setError('');
  }

  async function search() {
    if (mode === 'cep' && postal.length !== 8) { setError('O CEP deve ter 8 dígitos.'); return; }
    if (mode === 'address' && (!value.endereco || !value.cidade || !value.estado)) {
      setError('Preencha endereço, cidade e UF antes de buscar.'); return;
    }
    const searchMode = mode;
    const searchSource = source;
    setBusy(true);
    setError('');
    setPending(null);
    onPendingChange(false);
    try {
      const items = await api.call<EnderecoGeocodificadoResponse[]>('buscar', {
        query: { endereco: searchMode === 'cep' ? `${cep}, Brasil` : address },
      });
      setResults({ mode: searchMode, source: searchSource, items });
      if (!items.length) setError('Nenhuma localização encontrada. Confira os dados ou marque o ponto no mapa.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível localizar. Marque o ponto no mapa ou tente novamente.');
    } finally { setBusy(false); }
  }

  function choose(point: MapChoice) {
    const item = matching ? results.items.find(result => result.latitude === point.latitude && result.longitude === point.longitude) : undefined;
    setPending({ point, mode, source, timezone: item?.fusoHorario });
    onPendingChange(true);
    setError('');
  }

  function confirm() {
    if (!visiblePending) return;
    onChange({ ...value, latitude: visiblePending.point.latitude, longitude: visiblePending.point.longitude,
      fusoHorario: visiblePending.timezone ?? value.fusoHorario ?? 'America/Sao_Paulo' });
    setPending(null);
    onPendingChange(false);
    setError('');
  }

  return <section className="address-options" aria-label="Localização da arena">
    <div className="address-mode-tabs" role="group" aria-label="Forma de localizar a arena">
      <button type="button" className="button secondary" aria-pressed={mode === 'address'} disabled={disabled} onClick={() => changeMode('address')}>Por endereço</button>
      <button type="button" className="button secondary" aria-pressed={mode === 'cep'} disabled={disabled} onClick={() => changeMode('cep')}>Por CEP</button>
      <button type="button" className="button secondary" aria-pressed={mode === 'map'} disabled={disabled} onClick={() => changeMode('map')}>Marcar no mapa</button>
    </div>
    {mode === 'address' && <p className="muted">A busca usa os campos Endereço, Bairro, Cidade e UF preenchidos acima.</p>}
    {mode === 'cep' && <><label>CEP<input type="text" inputMode="numeric" value={cep} maxLength={9} placeholder="00000-000" disabled={disabled}
      onChange={event => { const digits = event.target.value.replace(/\D/g, '').slice(0, 8); setCep(digits.replace(/^(\d{5})(\d)/, '$1-$2')); setPending(null); onPendingChange(false); }} /></label><p className="muted">O CEP localiza o ponto aproximado. Preencha também endereço, cidade e UF acima para concluir o cadastro.</p></>}
    {mode !== 'map' && <button type="button" className="button secondary" disabled={disabled || busy} onClick={() => void search()}>
      {busy ? 'Buscando…' : mode === 'cep' ? 'Buscar pelo CEP' : 'Buscar pelo endereço'}
    </button>}
    {!!choices.length && <div className="address-results" aria-label="Localizações encontradas">{choices.map((point, index) =>
      <button type="button" className="button secondary" aria-pressed={visiblePending?.point.latitude === point.latitude && visiblePending.point.longitude === point.longitude}
        key={`${point.latitude}-${point.longitude}-${index}`} disabled={disabled} onClick={() => choose(point)}>{index + 1}. {point.label}</button>)}</div>}
    <p className="muted">{mode === 'map' ? 'Toque no mapa para marcar o ponto. Você pode arrastar, ampliar e mover o marcador.'
      : 'Escolha um resultado e confira o ponto no mapa. Se necessário, toque no mapa ou arraste o marcador para ajustar.'}</p>
    <Suspense fallback={<p role="status">Carregando mapa…</p>}>
      <AddressMap choices={choices} selected={selected} onChoose={choose} disabled={disabled} />
    </Suspense>
    {visiblePending && <p className="address-pending" role="status">Ponto escolhido. Confirme a localização para usar essas coordenadas no cadastro.</p>}
    <button type="button" className="button primary" disabled={disabled || !visiblePending} onClick={confirm}>Confirmar localização</button>
    {confirmed && !visiblePending && <p className="muted" role="status">✓ Localização confirmada. Ao alterar o endereço, confirme novamente.</p>}
    {error && <p className="alert error" role="alert">{error}</p>}
  </section>;
}
