import { createApp } from './app.ts';
import { readConfig } from './config.ts';

const config = readConfig();
const server = createApp({ config });
server.listen(config.port, config.host, () => {
  console.log(`Juppi BFF: http://${config.host}:${config.port} (${config.provider === 'http' ? 'API real' : 'demonstração'})`);
});
server.on('error', (error) => { console.error(`Não foi possível iniciar o BFF: ${error.message}`); process.exitCode = 1; });
function stop() {
  server.close(() => process.exit());
  setTimeout(() => { server.closeAllConnections(); process.exit(1); }, 5000).unref();
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
