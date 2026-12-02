import { useEffect, useState } from 'react';
import { profileService } from './api';
import type { EditableProfile, ProfileKind } from './profileService';

export function useProfileEditor(kind: ProfileKind, onChanged: (name: string) => void) {
  const [profile, setProfile] = useState<EditableProfile | null>(null);
  const [photo, setPhoto] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    profileService.load(kind).then(async p => {
      if (!active) return;
      setProfile(p);
      if (p.hasPhoto) {
        try { const src = await profileService.photo(); if (active) setPhoto(src); }
        catch { if (active) setError('Não foi possível carregar a foto. Os dados do cadastro estão disponíveis.'); }
      } else setPhoto('');
    }).catch(e => { if (active) setError(e instanceof Error ? e.message : 'Não foi possível carregar o cadastro.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [kind, revision]);
  function reload() { setLoading(true); setError(''); setNotice(''); setRevision(v => v + 1); }
  function change(field: 'name' | 'tradeName' | 'phone', value: string) { setProfile(p => p ? { ...p, [field]: value } : p); setNotice(''); }
  async function save() {
    if (!profile || busy) return;
    setBusy(true); setError(''); setNotice('');
    try { const p = await profileService.save(profile); setProfile(p); onChanged(p.name); setNotice('Cadastro atualizado.'); }
    catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível salvar.'); }
    finally { setBusy(false); }
  }
  async function savePhoto(form: FormData, preview: string) {
    if (!profile || busy) return false;
    setBusy(true); setError(''); setNotice('');
    try { const p = await profileService.upload(form, profile.version); setProfile(current => current ? { ...current, version: p.versao!, hasPhoto: true } : current); setPhoto(preview); setNotice('Foto atualizada.'); return true; }
    catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível enviar a foto.'); return false; }
    finally { setBusy(false); }
  }
  async function removePhoto() {
    if (!profile || busy) return;
    setBusy(true); setError(''); setNotice('');
    try { const p = await profileService.removePhoto(profile.version); setProfile(current => current ? { ...current, version: p.versao!, hasPhoto: false } : current); setPhoto(''); setNotice('Foto removida.'); }
    catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível remover a foto.'); }
    finally { setBusy(false); }
  }
  return { profile, photo, loading, busy, error, notice, change, reload, save, savePhoto, removePhoto };
}
