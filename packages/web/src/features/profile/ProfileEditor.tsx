import { useState } from 'react';
import type { AuthAccount } from '../../types/api';
import { useProfileEditor } from './useProfileEditor';
import { validatePhoto } from './profileService';

export function ProfileEditor({ account, onChanged }: { account: AuthAccount; onChanged: (name: string) => void }) {
  const editor = useProfileEditor(account.role === 'athlete' ? 'athlete' : 'owner', onChanged);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  async function select(file?: File) {
    setFile(null); setPreview(''); setError('');
    if (!file) return;
    try { validatePhoto(file.type, file.size); const src = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = reject; reader.readAsDataURL(file); }); setFile(file); setPreview(src); }
    catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível selecionar a foto.'); }
  }
  async function upload() { if (!file) return; const form = new FormData(); form.append('foto', file); if (await editor.savePhoto(form, preview)) { setFile(null); setPreview(''); } }
  const p = editor.profile;
  if (editor.loading) return <p role="status">Carregando cadastro…</p>;
  return <section className="panel account-panel">
    <h2>Configurações · Meu cadastro</h2>
    {p && <><form onSubmit={e => { e.preventDefault(); void editor.save(); }}>
      <label>{account.role === 'athlete' ? 'Nome completo' : 'Razão social / nome do titular'}<input required maxLength={account.role === 'athlete' ? 150 : 150} value={p.name} disabled={editor.busy} onChange={e => editor.change('name', e.target.value)} /></label>
      {account.role === 'owner' && <><label>Nome fantasia<input value={p.tradeName} maxLength={150} disabled={editor.busy} onChange={e => editor.change('tradeName', e.target.value)} /></label><label>Telefone<input value={p.phone} maxLength={20} disabled={editor.busy} onChange={e => editor.change('phone', e.target.value)} /></label></>}
      <label>E-mail<input value={p.email} readOnly /></label><label>CPF / CNPJ<input value={p.document} readOnly /></label>
      {p.birthDate && <label>Data de nascimento<input value={p.birthDate} readOnly /></label>}
      <p className="muted">{account.role === 'owner' ? 'E-mail e CPF/CNPJ não podem ser alterados pelo serviço atual.' : 'E-mail, CPF e data de nascimento não podem ser alterados pelo serviço atual.'}</p>
      <button className="button primary" disabled={editor.busy}>Salvar cadastro</button>
    </form>
    {account.role === 'athlete' && <section aria-label="Foto do atleta"><h3>Foto do atleta</h3>
      {(preview || editor.photo) && <img src={preview || editor.photo} alt="Foto do atleta" width={104} height={104} style={{ borderRadius: '50%', objectFit: 'cover' }} />}
      <label>Adicionar ou trocar foto (JPG/PNG, até 2 MB)<input type="file" accept="image/jpeg,image/png" disabled={editor.busy} onChange={e => void select(e.target.files?.[0])} /></label>
      {file && <button className="button primary" disabled={editor.busy} onClick={() => void upload()}>Salvar foto</button>}
      {p.hasPhoto && !file && <button className="button secondary" disabled={editor.busy} onClick={() => { if (window.confirm('Remover a foto do atleta?')) void editor.removePhoto(); }}>Remover foto</button>}
    </section>}</>}
    {editor.notice && <p className="alert" role="status">{editor.notice}</p>}
    {(editor.error || error) && <><p className="alert error" role="alert">{editor.error || error}</p><button className="button secondary" disabled={editor.busy} onClick={() => {setFile(null);setPreview('');setError('');editor.reload();}}>Recarregar cadastro</button></>}
  </section>;
}
