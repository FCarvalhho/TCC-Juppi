import { criarProxyWebhook, ROTA_WEBHOOK } from './proxy-webhook.mjs';

const servidor = criarProxyWebhook({
  urlBackend: process.env.JUPPI_TUNEL_BACKEND_URL || 'http://backend:8082',
});
servidor.listen(8080, '0.0.0.0', () => {
  console.log(`Proxy preparado: somente POST ${ROTA_WEBHOOK}.`);
});
servidor.on('error', () => {
  console.error('Não foi possível iniciar o proxy do webhook.');
  process.exitCode = 1;
});
function encerrar() {
  servidor.close(() => process.exit(0));
  servidor.closeAllConnections();
}
process.on('SIGTERM', encerrar);
process.on('SIGINT', encerrar);
