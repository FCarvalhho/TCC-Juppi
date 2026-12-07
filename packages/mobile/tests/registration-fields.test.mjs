import test from 'node:test';
import assert from 'node:assert/strict';
import {formatBirthDate,birthDateToISO,validateRegistration,registrationFieldErrors,registrationConflictErrors} from '../src/features/registration/services/registrationFields.ts';
import {signupFieldErrors} from '../../web/src/features/auth/signupService.ts';
const good={role:'athlete',name:'Atleta teste',document:'12345678901',email:'teste@example.com',password:'SenhaDeTeste123!',birthDate:'2000-02-29',phone:''};
test('nascimento brasileiro preserva dia e mês no DTO e recusa entrada incompleta',()=>{
 assert.equal(formatBirthDate('29022000'),'29/02/2000');assert.equal(formatBirthDate('29/02/2000'),'29/02/2000');assert.equal(birthDateToISO('29/02/2000'),'2000-02-29');assert.equal(birthDateToISO('01/12/2000'),'2000-12-01');assert.equal(birthDateToISO('12/02/20'),'');
});
test('validação exibe erros nos campos sem aceitar data inexistente',()=>{
 assert.deepEqual(validateRegistration(good,good.password),{});
 const errors=validateRegistration({...good,name:'',document:'1',email:'a',password:'curta',birthDate:birthDateToISO('31/02/2000')},'outra');
 for(const field of ['name','document','email','password','birthDate','confirmPassword'])assert.ok(errors[field],field);
 assert.ok(errors.birthDate.includes('DD/MM/AAAA'));
});
test('cadastro vazio não acusa senhas diferentes',()=>{
 const errors=validateRegistration({...good,role:'owner',name:'',document:'',phone:'',email:'',password:''},'');
 assert.ok(errors.password);
 assert.equal(errors.confirmPassword,undefined);
 assert.equal(validateRegistration({...good,password:'SenhaDeTeste123!'},'').confirmPassword,'Confirme a senha.');
});
test('validadores web e mobile concordam nos erros do gestor',()=>{
 const input={...good,role:'owner',document:'12',phone:''};const mobile=validateRegistration(input,'outra'),web=signupFieldErrors(input,'outra');
 assert.equal(web.document,mobile.document);assert.equal(web.confirmation,mobile.confirmPassword);
 for(const length of [8,11,12,128,129]){const p='a'.repeat(length);assert.equal(!!signupFieldErrors({...input,document:'12345678901',password:p},p).password,length<12||length>128);}
});
test('erros por campo recebidos do serviço são associados ao formulário',()=>{
 assert.deepEqual(registrationFieldErrors([{campo:'email',mensagem:'E-mail já utilizado'},{campo:'cpf',mensagem:'CPF inválido'}]),{email:'E-mail já utilizado',document:'CPF inválido'});
});
test('conflito genérico indica e-mail e documento sem atribuir a causa incorreta',()=>{
 const errors=registrationConflictErrors(409,'Cadastro duplicado ou restrição de integridade e disponibilidade.');
 assert.match(errors.email,/e-mail pode já estar cadastrado/i);
 assert.match(errors.document,/CPF\/CNPJ pode já estar cadastrado/i);
 assert.deepEqual(registrationConflictErrors(400,'Cadastro duplicado'),{});
});
