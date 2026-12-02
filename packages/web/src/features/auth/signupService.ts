import { api } from '../live/api';
import { validateForm } from '../live/validation';

export type SignupInput = { name: string; email: string; password: string; document: string; phone: string };
export async function registerAccount(input: SignupInput) {
  const body = { email: input.email.trim().toLowerCase(), senha: input.password, razaoSocial: input.name.trim(), tipoDocumento: input.document.length > 11 ? 'CNPJ' : 'CPF', numeroDocumento: input.document, telefone: input.phone || undefined };
  const errors = validateForm('CadastroProprietarioRequest', body);
  if (errors.length) throw new Error(errors.map(e => e.mensagem).join('\n'));
  await api.call('cadastrarProprietario', { body });
  return 'Conta criada. Entre com seu e-mail e senha.';
}
