import { useEffect, useState } from 'react';
import { api } from '../live/api';

type Kind = 'arena' | 'court';
export function CatalogPhotoControl({ kind, id, hasPhoto, onChange }: { kind: Kind; id: string; hasPhoto: boolean; onChange: () => void }) {
  const [preview, setPreview] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (!hasPhoto) return;
    let active = true;
    api.catalogPhoto(kind, id).then(src => { if (active) setPreview(src); }).catch(() => { if (active) setError('Não foi possível carregar a foto atual.'); });
    return () => { active = false; };
  }, [kind, id, hasPhoto]);

  function select(next?: File) {
    setError(''); setNotice('');
    if (!next) { setFile(null); return; }
    if (!['image/jpeg', 'image/png'].includes(next.type)) { setError('Escolha uma imagem JPG ou PNG.'); return; }
    if (!next.size || next.size > 2 * 1024 * 1024) { setError('A foto deve ter até 2 MB e não pode estar vazia.'); return; }
    setFile(next);
  }
  async function upload() {
    if (!file || busy) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const form = new FormData(); form.append('foto', file);
      await api.call(kind === 'arena' ? 'catalogPhotoArenaUpload' : 'catalogPhotoCourtUpload', { params: { [kind === 'arena' ? 'arena' : 'quadra']: id }, body: form });
      setPreview(await api.catalogPhoto(kind, id)); setFile(null); setNotice('Foto salva.'); onChange();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível salvar a foto.'); }
    finally { setBusy(false); }
  }
  async function remove() {
    if (busy || !window.confirm('Remover esta foto?')) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await api.call(kind === 'arena' ? 'catalogPhotoArenaRemove' : 'catalogPhotoCourtRemove', { params: { [kind === 'arena' ? 'arena' : 'quadra']: id } });
      setPreview(''); setFile(null); setNotice('Foto removida.'); onChange();
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível remover a foto.'); }
    finally { setBusy(false); }
  }
  return <div className="catalog-photo-control">
    {preview && <img src={preview} alt={`Foto ${kind === 'arena' ? 'da arena' : 'da quadra'}`} />}
    <label>{preview ? 'Trocar foto principal' : 'Adicionar foto principal'}<input type="file" accept="image/jpeg,image/png" disabled={busy} onChange={event => select(event.target.files?.[0])} /></label>
    <p className="muted">JPG ou PNG, até 2 MB. A imagem pode ter no máximo 4096 × 4096 pixels.</p>
    <div className="catalog-photo-actions">{file && <button className="button secondary" disabled={busy} onClick={() => void upload()}>{busy ? 'Salvando…' : 'Salvar foto'}</button>}
      {(preview || hasPhoto) && <button className="text-button danger" disabled={busy} onClick={() => void remove()}>Remover foto</button>}</div>
    {notice && <p role="status">{notice}</p>}{error && <p className="alert error" role="alert">{error}</p>}
  </div>;
}
