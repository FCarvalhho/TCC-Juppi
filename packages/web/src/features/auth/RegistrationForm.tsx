import { useState } from 'react';
import { registerAccount } from './signupService';

export function RegistrationForm({ onBack }: { onBack: () => void }) {
  const [name, setName] = useState(''), [email, setEmail] = useState(''), [password, setPassword] = useState(''), [confirmation, setConfirmation] = useState('');
  const [document, setDocument] = useState(''), [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [success, setSuccess] = useState('');
  async function submit() {
    setError(''); if (password !== confirmation) { setError('As senhas não coincidem.'); return; }
    setBusy(true);
    try { setSuccess(await registerAccount({ name, email, password, document, phone })); setPassword(''); setConfirmation(''); }
    catch (e) { setError(e instanceof Error ? e.message : 'Não foi possível cadastrar.'); }
    finally { setBusy(false); }
  }
  return <><h2>Criar minha conta</h2>{!success && <form onSubmit={e => { e.preventDefault(); void submit(); }}>
    <fieldset disabled={busy} style={{ border: 0, padding: 0, margin: 0 }}>
      <label>Razão social / nome do titular<input required value={name} maxLength={150} onChange={e => setName(e.target.value)} /></label>
      <label>CPF ou CNPJ<input required value={document} inputMode="numeric" maxLength={14} onChange={e => setDocument(e.target.value.replace(/\D/g, ''))} /></label>
      <label>Telefone<input value={phone} maxLength={20} onChange={e => setPhone(e.target.value)} /></label>
      <label>E-mail<input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></label>
      <label>Senha (12 a 128 caracteres)<input type="password" minLength={12} maxLength={128} required autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} /></label>
      <label>Confirmar senha<input type="password" required autoComplete="new-password" value={confirmation} onChange={e => setConfirmation(e.target.value)} /></label>
      <button className="button primary full" disabled={busy}>{busy ? 'Criando conta…' : 'Criar conta'}</button>
    </fieldset>
  </form>}
  {error && <p className="alert error" role="alert">{error}</p>}{success && <p className="alert" role="status">{success}</p>}
  <button className="button secondary full" disabled={busy} onClick={onBack}>Voltar para entrar</button></>;
}

