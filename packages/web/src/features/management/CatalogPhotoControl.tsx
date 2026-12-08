import { useEffect, useRef, useState } from 'react';
import { api } from '../live/api';

type Kind = 'arena' | 'court';
export function CatalogPhotoControl({ kind, id, hasPhoto, onChange }: { kind: Kind; id: string; hasPhoto: boolean; onChange: () => void }) {
  const [preview, setPreview] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const [localPreview, setLocalPreview] = useState('');
  const selection = useRef(0);
  function clearSelection() { selection.current++; setFile(null); setLocalPreview(''); }
  useEffect(() => {
    if (!hasPhoto) return;
    let active = true;
    api.catalogPhoto(kind, id).then(src => { if (active) setPreview(src); }).catch(() => { if (active) setError('Não foi possível carregar a foto atual.'); });
    return () => { active = false; };
  }, [kind, id, hasPhoto]);

  function select(next?: File) {
    setError(''); setNotice('');
    clearSelection();
    if (!next) return;
    if (!['image/jpeg', 'image/png'].includes(next.type)) { setError('Escolha uma imagem JPG ou PNG.'); return; }
    if (!next.size || next.size > 2 * 1024 * 1024) { setError('A foto deve ter até 2 MB e não pode estar vazia.'); return; }
    setFile(next);
    const current = selection.current;
    const reader = new FileReader();
    reader.onload = () => { if (selection.current === current) setLocalPreview(String(reader.result)); };
    reader.onerror = () => { if (selection.current === current) { clearSelection(); setError('Não foi possível abrir a imagem escolhida.'); } };
    reader.readAsDataURL(next);
  }
  async function upload() {
    if (!file || busy) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const form = new FormData(); form.append('foto', file);
      await api.call(kind === 'arena' ? 'catalogPhotoArenaUpload' : 'catalogPhotoCourtUpload', { params: { [kind === 'arena' ? 'arena' : 'quadra']: id }, body: form });
      setPreview(await api.catalogPhoto(kind, id)); clearSelection(); setNotice('Foto salva.'); onChange();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível salvar a foto.'); }
    finally { setBusy(false); }
  }
  async function remove() {
    if (busy || !window.confirm('Remover esta foto?')) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await api.call(kind === 'arena' ? 'catalogPhotoArenaRemove' : 'catalogPhotoCourtRemove', { params: { [kind === 'arena' ? 'arena' : 'quadra']: id } });
      setPreview(''); clearSelection(); setNotice('Foto removida.'); onChange();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível remover a foto.'); }
    finally { setBusy(false); }
  }
  const shown = localPreview || preview;
  return <div className="catalog-photo-control">
    <strong>Foto principal {kind === 'arena' ? 'da arena' : 'da quadra'}</strong>
    <div className="catalog-photo-drop" onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); if (!busy) select(event.dataTransfer.files[0]); }}>
      {shown ? <img src={shown} alt={file ? 'Prévia da foto escolhida' : `Foto ${kind === 'arena' ? 'da arena' : 'da quadra'}`} />
        : <span className="catalog-photo-empty" aria-hidden="true">▧</span>}
      <div><strong>{file ? 'Confira a foto antes de salvar' : preview ? 'Foto atual' : 'Adicione uma foto ao catálogo'}</strong>
        <p className="muted">{file ? file.name : 'Escolha uma imagem ou arraste-a para esta área.'}</p></div>
      <input ref={input} type="file" accept="image/jpeg,image/png" hidden disabled={busy} aria-label="Escolher foto principal" onChange={event => { select(event.target.files?.[0]); event.target.value = ''; }} />
      <button type="button" className="button secondary" disabled={busy} onClick={() => input.current?.click()}>{shown ? 'Trocar imagem' : 'Escolher imagem'}</button>
    </div>
    <p className="muted">JPG ou PNG, até 2 MB e 4096 × 4096 pixels.</p>
    <div className="catalog-photo-actions">{file && <><button type="button" className="button primary" disabled={busy} onClick={() => void upload()}>{busy ? 'Salvando…' : 'Salvar esta foto'}</button><button type="button" className="button secondary" disabled={busy} onClick={clearSelection}>Descartar escolha</button></>}
      {!file && (preview || hasPhoto) && <button type="button" className="text-button danger" disabled={busy} onClick={() => void remove()}>Remover foto atual</button>}</div>
    {notice && <p role="status">{notice}</p>}{error && <p className="alert error" role="alert">{error}</p>}
  </div>;
}
