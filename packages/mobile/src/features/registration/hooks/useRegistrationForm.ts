import { useRef, useState } from 'react';
import type { RegistrationService, UserRole } from '../types/registration';

export function useRegistrationForm(role: UserRole, service: RegistrationService) {
  const [document,setDocument]=useState('');
  const [birthDate,setBirthDate]=useState('');
  const [phone,setPhone]=useState('');
  const [documentType,setDocumentType]=useState<'CPF'|'CNPJ'>('CPF');
  const [name, setName] = useState('');
  const [arenaName, setArenaName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [success, setSuccess] = useState(false);
  const revision = useRef(0);

  function edit(setter: (value: string) => void, value: string) {
    revision.current += 1;
    setter(value);
    setSuccess(false);
    setFeedback('');
  }

  async function submit() {
    const normalizedEmail = email.trim().toLowerCase();
    setSuccess(false);
    if (!name.trim() || !normalizedEmail || !password || !confirmPassword) {
      setFeedback('Preencha todos os campos.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setFeedback('Digite um e-mail válido.');
      return;
    }
    if (password.length < 12 || password.length > 128) {
      setFeedback('A senha deve ter de 12 a 128 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setFeedback('As senhas não coincidem.');
      return;
    }
    setLoading(true);
    setFeedback('');
    const submittedRevision = revision.current;
    try {
      const result = await service.register({ role, name: name.trim(), email: normalizedEmail, password, document, documentType, birthDate, phone,
        ...(role === 'owner' ? { arenaName: arenaName.trim() } : {}) });
      if (submittedRevision === revision.current) {
        setSuccess(result.ok);
        setFeedback(result.message);
      }
    } catch (error) {
      if (submittedRevision === revision.current) setFeedback(error instanceof Error ? error.message : 'Não foi possível concluir o cadastro.');
    } finally {
      setLoading(false);
    }
  }

  return {
    document,setDocument,birthDate,setBirthDate,phone,setPhone,documentType,setDocumentType,
    name, setName: (value: string) => edit(setName, value),
    arenaName, setArenaName: (value: string) => edit(setArenaName, value),
    email, setEmail: (value: string) => edit(setEmail, value),
    password, setPassword: (value: string) => edit(setPassword, value),
    confirmPassword, setConfirmPassword: (value: string) => edit(setConfirmPassword, value),
    loading, feedback, success, submit,
  };
}
