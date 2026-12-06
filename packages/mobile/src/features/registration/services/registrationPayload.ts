import type { RegistrationInput } from '../types/registration';
export function registrationPayload(p:RegistrationInput){
 const common={email:p.email.trim().toLowerCase(),senha:p.password};
 const document=(p.document??'').replace(/\D/g,'');
 return p.role==='owner'?{...common,razaoSocial:p.name.trim(),tipoDocumento:document.length>11?'CNPJ':'CPF',numeroDocumento:document,telefone:p.phone?.trim()||undefined}:{...common,nomeCompleto:p.name.trim(),cpf:document,dataNascimento:p.birthDate?.trim()??''};
}
