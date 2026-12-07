import type { RegistrationInput } from '../types/registration';
import { validateForm, type FieldError } from '../../live/validation';
import { registrationPayload } from './registrationPayload';

export {formatBirthDate,birthDateToISO} from '../../../lib/dateInput';
export function registrationFieldErrors(errors: FieldError[]): Record<string, string> {
  const keys: Record<string,string> = {nomeCompleto:'name',razaoSocial:'name',email:'email',senha:'password',cpf:'document',numeroDocumento:'document',dataNascimento:'birthDate',telefone:'phone'};
  const result: Record<string,string> = {};
  for (const error of errors) {
    const key = keys[error.campo];
    if (key && !result[key]) result[key] = key === 'birthDate' ? error.mensagem.replace('AAAA-MM-DD', 'DD/MM/AAAA') : error.mensagem;
  }
  return result;
}
export function registrationConflictErrors(status: number, message: string): Record<string, string> {
  if (status !== 409 || !message.includes('Cadastro duplicado')) return {};
  return {
    email: 'Este e-mail pode já estar cadastrado. Confira também o CPF/CNPJ.',
    document: 'Este CPF/CNPJ pode já estar cadastrado. Confira também o e-mail.',
  };
}
export function validateRegistration(input: RegistrationInput, confirmation: string) {
  const errors = registrationFieldErrors(validateForm(input.role === 'owner' ? 'CadastroProprietarioRequest' : 'CadastroAtletaRequest', registrationPayload(input)));
  if (input.password && !confirmation) errors.confirmPassword = 'Confirme a senha.';
  else if (input.password && input.password !== confirmation) errors.confirmPassword = 'As senhas não coincidem.';
  return errors;
}
