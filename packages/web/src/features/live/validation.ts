import { schemas, type Schema } from './contracts.ts';
export type FieldError = { campo: string; mensagem: string };
export function resolveSchema(s: Schema): Schema { return s.$ref ? schemas[s.$ref.split('/').at(-1)!] : s; }
export const fieldLabels: Record<string,string> = {
 email:'E-mail',senha:'Senha',nomeCompleto:'Nome completo',cpf:'CPF',dataNascimento:'Data de nascimento',razaoSocial:'Razão social / nome do titular',nomeFantasia:'Nome fantasia',tipoDocumento:'Tipo de documento',numeroDocumento:'CPF ou CNPJ',telefone:'Telefone',nome:'Nome',descricao:'Descrição',endereco:'Endereço',bairro:'Bairro',cidade:'Cidade',estado:'UF',latitude:'Latitude',longitude:'Longitude',fusoHorario:'Fuso horário',telefoneContato:'Telefone de contato',tipoPiso:'Tipo de piso',coberta:'Quadra coberta',iluminada:'Com iluminação',esporteIds:'Modalidades',esporteId:'Modalidade',precoHora:'Preço por hora (R$)',precoSessao:'Preço por sessão (R$)',unidadeCobranca:'Cobrança',duracaoSessaoMinutos:'Duração da sessão (minutos)',diaDaSemana:'Dia da semana (0 domingo a 6 sábado)',horaInicio:'Abertura',horaFim:'Fechamento',antecedenciaMinutos:'Antecedência mínima (minutos)',inicio:'Início',fim:'Fim',quantidadeHoras:'Quantidade de horas',metodo:'Forma de pagamento',quadraId:'Quadra',beneficioId:'Benefício',modoInicio:'Tipo de início',nomeCliente:'Nome do cliente',cpfCliente:'CPF do cliente',motivo:'Motivo',valor:'Valor recebido (R$)',nota:'Nota (1 a 5)',comentario:'Comentário',percentualBeneficio:'Benefício (%)',validadeSemanas:'Validade (semanas)',data:'Data',raioKm:'Raio de busca (km)',precoMin:'Preço mínimo',precoMax:'Preço máximo',token:'Código de recuperação',reservaId:'Reserva',pagina:'Página',versao:'Versão',confirmPassword:'Confirmar senha'
};
export function label(key:string){return fieldLabels[key]??key.replace(/([a-z])([A-Z])/g,'$1 $2');}
export function validateValue(schema: Schema, input: unknown, path='', errors: FieldError[]=[]): FieldError[] {
 const s=resolveSchema(schema); const fail=(mensagem:string)=>errors.push({campo:path,mensagem});
 if(s.type==='object') {
  if(!input||typeof input!=='object'||Array.isArray(input)){fail('Envie os campos solicitados.');return errors;}
  const obj=input as Record<string,unknown>;
  for(const name of s.required??[])if(obj[name]===undefined||obj[name]===null||typeof obj[name]==='string'&&!(obj[name] as string).trim())errors.push({campo:path?`${path}.${name}`:name,mensagem:`Informe ${label(name).toLowerCase()}.`});
  for(const [name,value] of Object.entries(obj))if(value!==undefined&&value!==null){const field=s.properties?.[name];if(!field)errors.push({campo:name,mensagem:'Campo não permitido.'});else validateValue(field,value,path?`${path}.${name}`:name,errors);}
 }else if(s.type==='array'){
  if(!Array.isArray(input)){fail('Selecione uma lista válida.');return errors;}
  if(s.minItems!==undefined&&input.length<s.minItems)fail(`Selecione pelo menos ${s.minItems} item(ns).`);
  if(s.maxItems!==undefined&&input.length>s.maxItems)fail(`Use no máximo ${s.maxItems} itens.`);
  input.forEach((v,i)=>validateValue(s.items??{},v,`${path}[${i}]`,errors));
 }else if(s.type==='string'){
  if(typeof input!=='string'){fail('Informe um texto válido.');return errors;}
  if(s.minLength!==undefined&&input.length<s.minLength)fail(`Use pelo menos ${s.minLength} caracteres.`);
  if(s.maxLength!==undefined&&input.length>s.maxLength)fail(`Use no máximo ${s.maxLength} caracteres.`);
  if(s.enum&&!s.enum.includes(input))fail('Selecione uma opção válida.');
  if(s.pattern&&!new RegExp(`^(?:${s.pattern})$`).test(input))fail('Formato inválido.');
  if(s.format==='email'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input))fail('Informe um e-mail válido.');
  if(s.format==='uuid'&&!/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(input))fail('Selecione um registro válido.');
  if(s.format==='date'&&(!/^\d{4}-\d{2}-\d{2}$/.test(input)||!Number.isFinite(Date.parse(input))||new Date(input).toISOString().slice(0,10)!==input))fail('Informe uma data existente (AAAA-MM-DD).');
  if(s.format==='date-time'&&(!/^\d{4}-\d{2}-\d{2}T.+(Z|[+-]\d{2}:\d{2})$/.test(input)||!Number.isFinite(Date.parse(input))))fail('Informe data e hora com fuso horário.');
 }else if(s.type==='number'||s.type==='integer'){
  if(typeof input!=='number'||!Number.isFinite(input)||s.type==='integer'&&!Number.isInteger(input))fail('Informe um número válido.');
  else {if(s.minimum!==undefined&&input<s.minimum)fail(`Mínimo: ${s.minimum}.`);if(s.maximum!==undefined&&input>s.maximum)fail(`Máximo: ${s.maximum}.`);}
 }else if(s.type==='boolean'&&typeof input!=='boolean')fail('Selecione sim ou não.');
 return errors;
}
export function validateBusiness(name:string,body:unknown, now=new Date()):FieldError[]{
 const errors:FieldError[]=[]; if(!body||typeof body!=='object')return errors;const b=body as Record<string,unknown>;
 const fail=(campo:string,mensagem:string)=>errors.push({campo,mensagem});
 if(/AtletaRequest$/.test(name)&&typeof b.dataNascimento==='string'){
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
  const [year,month,day]=today.split('-').map(Number); const maxDay=new Date(Date.UTC(year-18,month,0)).getUTCDate();
  const cutoff=`${year-18}-${String(month).padStart(2,'0')}-${String(Math.min(day,maxDay)).padStart(2,'0')}`;
  if(b.dataNascimento>cutoff)fail('dataNascimento','Cadastro permitido apenas a atletas com 18 anos ou mais.');
 }
 if(b.tipoDocumento&&typeof b.numeroDocumento==='string'&&!new RegExp(b.tipoDocumento==='CPF'?'^\\d{11}$':'^\\d{14}$').test(b.numeroDocumento))fail('numeroDocumento',`Informe ${b.tipoDocumento==='CPF'?11:14} dígitos, sem pontuação.`);
 if(name==='ArenaRequest'&&b.fusoHorario){try{new Intl.DateTimeFormat('pt-BR',{timeZone:String(b.fusoHorario)});}catch{fail('fusoHorario','Fuso horário inválido.');}}
 if(name==='QuadraRequest'){
  if((b.esporteId!=null)===(b.esporteIds!=null))fail('esporteIds','Selecione as modalidades sem duplicar os campos de identificação.');
  if(b.unidadeCobranca==='POR_SESSAO'?b.precoHora!=null:b.precoSessao!=null)fail('precoHora','Informe apenas o preço da unidade escolhida.');
  const ids=Array.isArray(b.esporteIds)?b.esporteIds:b.esporteId?[b.esporteId]:[];
  if(!ids.length||ids.some(x=>typeof x!=='number'||x<=0)||new Set(ids).size!==ids.length)fail('esporteIds','Selecione modalidades válidas, sem duplicação.');
  const session=b.unidadeCobranca==='POR_SESSAO';const p=session?b.precoSessao:b.precoHora;
  if(typeof p!=='number'||p<=0||Math.abs(p*100-Math.round(p*100))>0.00001)fail(session?'precoSessao':'precoHora','Informe preço positivo com até duas casas decimais.');
  if(session&&!(typeof b.duracaoSessaoMinutos==='number'&&b.duracaoSessaoMinutos>0))fail('duracaoSessaoMinutos','Informe a duração da sessão.');
  if(!session&&b.duracaoSessaoMinutos!=null)fail('duracaoSessaoMinutos','Cobrança por hora não aceita duração de sessão.');
 }
 if(typeof b.quantidadeHoras==='number'&&b.quantidadeHoras<=0)fail('quantidadeHoras','Informe horas inteiras positivas.');
 if(name==='HorarioRequest'){
  const validTime=(v:unknown)=>/^(?:[01]\d|2[0-3]):[0-5]\d(?::00)?$/.test(String(v));
  if(!validTime(b.horaInicio)||!validTime(b.horaFim))fail('horaInicio','Informe um horário entre 00:00 e 23:59.');
  if(!/^\d{2}:\d{2}(:00)?$/.test(String(b.horaInicio))||!/^\d{2}:\d{2}(:00)?$/.test(String(b.horaFim))||String(b.horaInicio)>=String(b.horaFim))fail('horaFim','O fechamento deve ser posterior à abertura, no mesmo dia.');
 }
 return errors;
}
export function validateForm(name:string,body:unknown):FieldError[]{
 if(name==='Horarios'){
  const errors=validateValue({type:'array',maxItems:28,items:{$ref:'#/components/schemas/HorarioRequest'}},body);
  if(Array.isArray(body))body.forEach((item,i)=>{errors.push(...validateBusiness('HorarioRequest',item).map(e=>({...e,campo:`[${i}].${e.campo}`})));for(let j=0;j<i;j++){const a=body[j] as Record<string,unknown>,b=item as Record<string,unknown>;if(a.diaDaSemana===b.diaDaSemana&&String(a.horaInicio)<String(b.horaFim)&&String(b.horaInicio)<String(a.horaFim))errors.push({campo:`[${i}]`,mensagem:'Os intervalos não podem se sobrepor.'});}});
  return errors;
 }
 return [...validateValue(schemas[name]??{},body),...validateBusiness(name,body)];
}
