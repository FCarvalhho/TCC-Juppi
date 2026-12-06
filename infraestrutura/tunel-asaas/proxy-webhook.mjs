import http from 'node:http';

export const ROTA_WEBHOOK = '/api/v1/webhooks/asaas';
const LIMITE_CORPO = 1024 * 1024;

// Publica somente a rota do provedor; nenhuma credencial é lida ou registrada aqui.
export function criarProxyWebhook({ urlBackend = 'http://backend:8082', limiteCorpo = LIMITE_CORPO, tempoLimite = 10000 } = {}) {
  const destino = new URL(urlBackend);
  if (destino.protocol !== 'http:' || destino.username || destino.password ||
      destino.pathname !== '/' || destino.search || destino.hash) {
    throw new Error('Informe somente a origem HTTP do backend, sem credenciais ou caminho.');
  }
  const servidor = http.createServer((requisicao, resposta) => {
    const responder = (codigo, mensagem) => {
      if (resposta.headersSent || resposta.destroyed) return;
      resposta.writeHead(codigo, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
      resposta.end(JSON.stringify({ mensagem }));
    };
    if (requisicao.method !== 'POST' || requisicao.url !== ROTA_WEBHOOK) {
      requisicao.resume();
      responder(404, 'Rota não encontrada.');
      return;
    }
    if (!/^application\/json(?:\s*;.*)?$/i.test(requisicao.headers['content-type'] ?? '') || requisicao.headers['content-encoding']) {
      requisicao.resume();
      responder(415, 'Envie JSON sem compressão.');
      return;
    }
    let tamanho = 0;
    let excedido = false;
    const partes = [];
    requisicao.on('data', parte => {
      tamanho += parte.length;
      if (tamanho > limiteCorpo) {
        excedido = true;
        partes.length = 0;
        responder(413, 'Corpo acima do limite permitido.');
      } else if (!excedido) partes.push(parte);
    });
    requisicao.on('error', () => responder(400, 'Requisição incompleta.'));
    requisicao.on('end', () => {
      if (excedido || resposta.destroyed) return;
      const corpo = Buffer.concat(partes);
      const cabecalhos = { 'content-type': 'application/json', 'content-length': corpo.length };
      const token = requisicao.headers['asaas-access-token'];
      if (typeof token === 'string') cabecalhos['asaas-access-token'] = token;
      const envio = http.request({ hostname: destino.hostname, port: destino.port || 80, path: ROTA_WEBHOOK,
        method: 'POST', headers: cabecalhos, timeout: tempoLimite }, retorno => {
        if (resposta.destroyed) { retorno.resume(); return; }
        resposta.writeHead(retorno.statusCode ?? 502, {
          'content-type': retorno.headers['content-type'] ?? 'application/json', 'cache-control': 'no-store'
        });
        retorno.on('error', () => resposta.destroy());
        retorno.pipe(resposta);
      });
      envio.on('timeout', () => envio.destroy(new Error('Tempo esgotado.')));
      envio.on('error', () => responder(503, 'Backend indisponível. Confira o serviço backend no Docker.'));
      resposta.on('close', () => { if (!resposta.writableEnded) envio.destroy(); });
      envio.end(corpo);
    });
  });
  servidor.requestTimeout = 15000;
  servidor.headersTimeout = 5000;
  return servidor;
}
