import http from 'node:http';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { criarProxyWebhook, ROTA_WEBHOOK } from './proxy-webhook.mjs';

function ouvir(servidor) { return new Promise(resolve => servidor.listen(0, '127.0.0.1', () => resolve(servidor.address().port))); }
function encerrar(servidor) { return new Promise(resolve => { servidor.close(resolve); servidor.closeAllConnections(); }); }
function chamar(porta, rota, { metodo = 'GET', corpo = '', cabecalhos = {} } = {}) {
  return new Promise((resolve, reject) => {
    const requisicao = http.request({ hostname:'127.0.0.1', port:porta, path:rota, method:metodo,
      headers:{ ...cabecalhos, 'content-length': Buffer.byteLength(corpo) } }, resposta => {
      const partes=[]; resposta.on('data', parte => partes.push(parte));
      resposta.on('end', () => resolve({ codigo:resposta.statusCode, corpo:Buffer.concat(partes).toString() }));
    });
    requisicao.on('error', reject); requisicao.end(corpo);
  });
}

test('somente POST na rota exata chega ao backend, com token e resposta preservados', async () => {
  let acessos = 0;
  const backend = http.createServer((requisicao, resposta) => {
    acessos++;
    assert.equal(requisicao.url, ROTA_WEBHOOK);
    assert.equal(requisicao.headers['asaas-access-token'], 'token-ficticio-do-teste');
    assert.equal(requisicao.headers.authorization, undefined);
    const partes=[]; requisicao.on('data', parte=>partes.push(parte));
    requisicao.on('end',()=>{
      assert.equal(Buffer.concat(partes).toString(), '{}');
      resposta.writeHead(403, {'content-type':'application/json'});resposta.end('{"codigo":"ACESSO_NEGADO"}');
    });
  });
  const portaBackend = await ouvir(backend);
  const proxy = criarProxyWebhook({ urlBackend: `http://127.0.0.1:${portaBackend}` });
  const porta = await ouvir(proxy);
  try {
    for (const rota of ['/', '/swagger-ui/index.html', '/api/v1/saude', '/api/v1/autenticacao/login',
      ROTA_WEBHOOK + '?rota=outra', ROTA_WEBHOOK + '/', '/api/v1/webhooks/%61saas']) {
      assert.equal((await chamar(porta,rota,{metodo:'POST',corpo:'{}',cabecalhos:{'content-type':'application/json'}})).codigo,404);
    }
    assert.equal((await chamar(porta,ROTA_WEBHOOK)).codigo,404);
    assert.equal(acessos,0);
    const resultado=await chamar(porta,ROTA_WEBHOOK,{metodo:'POST',corpo:'{}',cabecalhos:{
      'content-type':'application/json', 'asaas-access-token':'token-ficticio-do-teste', 'authorization':'nao-encaminhar'
    }});
    assert.equal(resultado.codigo,403);assert.equal(resultado.corpo,'{"codigo":"ACESSO_NEGADO"}');assert.equal(acessos,1);
  } finally { await encerrar(proxy);await encerrar(backend); }
});

test('rejeita tipo de conteúdo e corpos excessivos sem encaminhar', async () => {
  const proxy=criarProxyWebhook({ limiteCorpo:8 });const porta=await ouvir(proxy);
  try {
    assert.equal((await chamar(porta,ROTA_WEBHOOK,{metodo:'POST',corpo:'texto'})).codigo,415);
    assert.equal((await chamar(porta,ROTA_WEBHOOK,{metodo:'POST',corpo:'123456789',cabecalhos:{'content-type':'application/json'}})).codigo,413);
  } finally { await encerrar(proxy); }
});

test('backend desligado produz 503, sem fingir confirmação de recebimento', async () => {
  const reserva=http.createServer();const portaBackend=await ouvir(reserva);await encerrar(reserva);
  const proxy=criarProxyWebhook({ urlBackend: `http://127.0.0.1:${portaBackend}` });const porta=await ouvir(proxy);
  try {
    assert.equal((await chamar(porta,ROTA_WEBHOOK,{metodo:'POST',corpo:'{}',cabecalhos:{'content-type':'application/json'}})).codigo,503);
  } finally { await encerrar(proxy); }
});

test('backend sem resposta expira a chamada com 503', async () => {
  const backend = http.createServer(requisicao => requisicao.resume());
  const portaBackend = await ouvir(backend);
  const proxy = criarProxyWebhook({ urlBackend: `http://127.0.0.1:${portaBackend}`, tempoLimite: 40 });
  const porta = await ouvir(proxy);
  try {
    assert.equal((await chamar(porta, ROTA_WEBHOOK, { metodo: 'POST', corpo: '{}',
      cabecalhos: { 'content-type': 'application/json' } })).codigo, 503);
  } finally { await encerrar(proxy); await encerrar(backend); }
});

test('recusa origem com credenciais, caminhos ou protocolo incompatível', () => {
  for (const urlBackend of ['https://backend:8082', 'http://usuario:senha@backend:8082',
    'http://backend:8082/outra-rota', 'http://backend:8082/?chave=segredo']) {
    assert.throws(() => criarProxyWebhook({ urlBackend }));
  }
});
