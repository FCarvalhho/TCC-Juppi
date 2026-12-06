import { birthDateToISO, formatBirthDate, registrationConflictErrors, registrationFieldErrors, validateRegistration } from '../services/registrationFields';
import { LiveError } from '../../live/client';
import { useRef, useState } from 'react';
import type { RegistrationService, UserRole } from '../types/registration';

export function useRegistrationForm(role: UserRole, service: RegistrationService) {
  const [document,setDocument]=useState('');
  const [birthDate,setBirthDate]=useState('');
  const [phone,setPhone]=useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [success, setSuccess] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string,string>>({});
  const revision = useRef(0);
  const submitting = useRef(false);

  function edit(setter: (value: string) => void, value: string) {
    if (submitting.current) return;
    setFieldErrors({});
    revision.current += 1;
    setter(value);
    setSuccess(false);
    setFeedback('');
  }

  async function submit() {
    if (submitting.current || success) return;
    const normalizedEmail = email.trim().toLowerCase();
    setSuccess(false);
    const input = { role, name, email: normalizedEmail, password, document, birthDate: birthDateToISO(birthDate), phone };
    const errors = validateRegistration(input, confirmPassword);
    setFieldErrors(errors);
    const first = ['name','document','birthDate','phone','email','password','confirmPassword'].find(key => errors[key]);
    if (first) { setFeedback(''); return first; }
    submitting.current = true;
    setLoading(true);
    setFeedback('');
    const submittedRevision = revision.current;
    try {
      const result = await service.register(input);
      if (submittedRevision === revision.current) {
        setSuccess(result.ok);
        if (result.ok) { setPassword(''); setConfirmPassword(''); }
        setFeedback(result.message);
        if (result.ok) return 'success';
      }
    } catch (error) {
      if (submittedRevision === revision.current) {
        if (error instanceof LiveError) {
          const errors = { ...registrationConflictErrors(error.status, error.message), ...registrationFieldErrors(error.fields) };
          setFieldErrors(errors);
          const first = ['name','document','birthDate','phone','email','password','confirmPassword'].find(key => errors[key]);
          setFeedback(first ? '' : error.message);
          return first;
        }
        setFeedback(error instanceof Error ? error.message : 'Não foi possível concluir o cadastro.');
      }
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  }

  return {
    document,setDocument:(value:string)=>edit(setDocument,value),
    birthDate,setBirthDate:(value:string)=>edit(setBirthDate,formatBirthDate(value)),
    phone,setPhone:(value:string)=>edit(setPhone,value.replace(/\D/g,'').slice(0,11)),
    name, setName: (value: string) => edit(setName, value),
    email, setEmail: (value: string) => edit(setEmail, value),
    password, setPassword: (value: string) => edit(setPassword, value),
    confirmPassword, setConfirmPassword: (value: string) => edit(setConfirmPassword, value),
    loading, feedback, fieldErrors, success, submit,
  };
}
