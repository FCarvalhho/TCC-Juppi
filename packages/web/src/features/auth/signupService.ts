import { api } from '../live/api';
import { validateForm } from '../live/validation';

export type SignupInput = { name: string; email: string; password: string; document: string; phone: string };
export function signupPayload(input: SignupInput) {
  const document=input.document.replace(/\D/g,'');
  const body = { email: input.email.trim().toLowerCase(), senha: input.password, razaoSocial: input.name.trim(), tipoDocumento: document.length > 11 ? 'CNPJ' : 'CPF', numeroDocumento: document, telefone: input.phone.replace(/\D/g,'') || undefined };
  return body;
}
export function signupFieldErrors(input: SignupInput, confirmation: string) {
  const keys: Record<string,string> = {razaoSocial:'name',numeroDocumento:'document',telefone:'phone',email:'email',senha:'password'};
  const errors: Record<string,string> = {};
  for (const error of validateForm('CadastroProprietarioRequest', signupPayload(input))) {
    const key = keys[error.campo]; if (key && !errors[key]) errors[key] = error.mensagem;
  }
  if (!confirmation || confirmation !== input.password) errors.confirmation = 'As senhas não coincidem.';
  return errors;
}
export async function registerAccount(input: SignupInput) {
  const body = signupPayload(input);
  const errors = validateForm('CadastroProprietarioRequest', body);
  if (errors.length) throw new Error(errors.map(e => e.mensagem).join('\n'));
  await api.call('cadastrarProprietario', { body });
  return 'Conta criada. Entre com seu e-mail e senha.';
}
