import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { randomUUID } from 'node:crypto';
import { createApp,closeApp } from '../src/app.ts';
import { readConfig } from '../src/config.ts';

test('BFF → Spring → PostgreSQL: cadastro, CRUD, foto, publicação e isolamento',{skip:!process.env.JUPPI_E2E_BACKEND_URL},async t=>{
 const backend=process.env.JUPPI_E2E_BACKEND_URL!;assert.equal(backend,'http://127.0.0.1:18081','Use apenas o ambiente temporário dedicado.');
 const server=createApp({config:readConfig({BACKEND_URL:backend})});server.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>closeApp(server));const base=`http://127.0.0.1:${(server.address() as AddressInfo).port}`;
 type Data=Record<string,unknown>;type Session={headers:Record<string,string>;channel:string};
 async function call(path:string,method='GET',body?:unknown,session?:Session,expected=200,extra:Record<string,string>={}){
  const multipart=body instanceof FormData;
  const res=await fetch(`${base}/api/v1/${session?.channel??'mobile'}${path}`,{method,headers:{...(session?.headers??{}),...(body!==undefined&&!multipart?{'Content-Type':'application/json'}:{}),...extra},body:body===undefined?undefined:multipart?body:JSON.stringify(body)});
  const payload=await res.json();assert.equal(res.status,expected,`${method} ${path}: ${JSON.stringify(payload.error)}`);return payload.data as Data;
 }
 const suffix=Date.now().toString();const pass='SenhaDeTeste123!';const email=`atleta-${suffix}@juppi.test`,ownerEmail=`owner-${suffix}@juppi.test`;
 await call('/core/autenticacao/cadastro-atleta','POST',{email,senha:pass,nomeCompleto:'Atleta Integração',cpf:suffix.slice(-11),dataNascimento:'2000-01-01'},undefined,201);
 const owner=await call('/core/autenticacao/cadastro-proprietario','POST',{email:ownerEmail,senha:pass,razaoSocial:'Arena Integração',tipoDocumento:'CPF',numeroDocumento:String(Number(suffix.slice(-11))+1)},undefined,201);
 async function login(email:string,senha:string,channel='mobile'):Promise<Session>{const res=await fetch(`${base}/api/v1/${channel}/auth/login`,{method:'POST',headers:{Origin:'http://localhost:5173','Content-Type':'application/json'},body:JSON.stringify({email,senha})});const p=await res.json();assert.equal(res.status,200);return {channel,headers:channel==='web'?{Origin:'http://localhost:5173',Cookie:res.headers.get('set-cookie')!.split(';')[0],'X-CSRF-Token':p.data.csrfToken}:{Authorization:`Bearer ${p.data.accessToken}`}};}
 const athlete=await login(email,pass);const manager=await login(ownerEmail,pass,'web');const admin=await login('admin@juppi.test',process.env.JUPPI_E2E_ADMIN_PASSWORD!,'web');
 const me=await call('/core/usuarios/eu/atleta','GET',undefined,athlete);
 const updated=await call('/core/usuarios/eu/atleta','PUT',{nomeCompleto:'Atleta Atualizado',versao:me.versao},athlete);assert.equal(updated.nomeCompleto,'Atleta Atualizado');
 await call('/core/usuarios/eu/atleta','PUT',{nomeCompleto:'Conflito',versao:me.versao},athlete,409);
 const sports=await call('/core/catalogo/esportes') as unknown as Data[];const sport=Number(sports[0].id);
 const interests=await call('/core/usuarios/eu/atleta/interesses','PUT',{esporteIds:[sport],versao:updated.versao},athlete);
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64');
 const form=new FormData();form.append('foto',new Blob([png],{type:'image/png'}),'foto.png');const photo=await call(`/core/usuarios/eu/atleta/foto?versao=${interests.versao}`,'PUT',form,athlete);
 const image=await fetch(`${base}/api/v1/mobile/core/usuarios/eu/atleta/foto`,{headers:athlete.headers});assert.equal(image.status,200);assert.equal(image.headers.get('content-type'),'image/png');
 await call(`/core/usuarios/eu/atleta/foto?versao=${photo.versao}`,'DELETE',undefined,athlete);
 await call(`/core/administracao/proprietarios/${owner.usuarioId}/aprovar`,'POST',undefined,admin);
 const arenaInput={nome:'Arena de teste',endereco:'Rua Teste 100',cidade:'São Paulo',estado:'SP',latitude:-23.55,longitude:-46.63,fusoHorario:'America/Sao_Paulo'};
 const arena=await call('/core/gestao/arenas','POST',arenaInput,manager,201);const arenaId=String(arena.id);
 await call(`/core/gestao/arenas/${arenaId}`,'PUT',{...arenaInput,nome:'Arena Atualizada'},manager);

 const courtInput={nome:'Quadra A',esporteIds:[sport],precoHora:100,unidadeCobranca:'POR_HORA',coberta:false,iluminada:true};
 const court=await call(`/core/gestao/arenas/${arenaId}/quadras`,'POST',courtInput,manager,201);const courtId=String(court.id);
 await call(`/core/gestao/quadras/${courtId}`,'PUT',{...courtInput,precoHora:120},manager);
 await call(`/core/gestao/quadras/${courtId}/horarios`,'PUT',Array.from({length:7},(_,diaDaSemana)=>({diaDaSemana,horaInicio:'08:00',horaFim:'22:00'})),manager);
 await call(`/core/administracao/arenas/${arenaId}/aprovar`,'POST',undefined,admin);
 await call(`/core/gestao/arenas/${arenaId}/configuracao-reservas`,'PUT',{antecedenciaMinutos:30},manager);
 await call(`/core/gestao/arenas/${arenaId}`,'DELETE',undefined,athlete,403);
 await call('/core/administracao/proprietarios','GET',undefined,athlete,403);
 const date=new Date(Date.now()+86400000).toISOString().slice(0,10);
 await call(`/core/catalogo/quadras/${courtId}/disponibilidade?data=${date}`);
 const bookingInput={quadraId:courtId,esporteId:sport,modoInicio:'AGENDADO',inicio:date+'T12:00:00-03:00',nomeCliente:'Cliente teste',quantidadeHoras:1};
 const booking=await call(`/core/gestao/arenas/${arenaId}/reservas-presenciais`,'POST',bookingInput,manager,201);
 const bookingId=String((booking.reserva as Data).id);
 await call(`/core/gestao/arenas/${arenaId}/reservas-presenciais`,'POST',bookingInput,manager,409);
 await call(`/core/gestao/reservas-presenciais/${bookingId}/recebimento-dinheiro`,'POST',{valor:120},manager);
 await call(`/core/gestao/reservas-presenciais/${bookingId}/cancelar`,'POST',{motivo:'Encerramento do teste isolado'},manager);
 await call('/core/reservas/online','POST',{quadraId:courtId,esporteId:sport,inicio:date+'T14:00:00-03:00',metodo:'PIX',quantidadeHoras:1},athlete,400);
 await call('/core/reservas/online','POST',{quadraId:courtId,esporteId:sport,inicio:date+'T14:00:00-03:00',metodo:'PIX',quantidadeHoras:1},athlete,503,{'Idempotency-Key':randomUUID()});
 await call(`/core/gestao/quadras/${courtId}/pausar`,'POST',undefined,manager);await call(`/core/gestao/quadras/${courtId}/reativar`,'POST',undefined,manager);
 await call(`/core/gestao/quadras/${courtId}`,'DELETE',undefined,manager);
 await call(`/core/gestao/arenas/${arenaId}`,'DELETE',undefined,manager);
 const athleteFinal=await call('/core/usuarios/eu/atleta','GET',undefined,athlete);await call('/core/usuarios/eu/atleta?versao='+athleteFinal.versao,'DELETE',undefined,athlete);
 await call('/auth/session','GET',undefined,athlete,401);
 const ownerFinal=await call('/core/usuarios/eu/proprietario','GET',undefined,manager);await call('/core/usuarios/eu/proprietario?versao='+ownerFinal.versao,'DELETE',undefined,manager);
 await call('/auth/logout','POST',undefined,admin);
 assert.ok(randomUUID());
});
