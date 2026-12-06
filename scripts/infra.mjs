import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const action = process.argv[2] ?? 'up';
const compose = ['compose', '--file', resolve(root, 'docker-compose.yml')];
function docker(args, quiet = false) {
  return new Promise((done, reject) => {
    const child = spawn('docker', args, { cwd: root, stdio: quiet ? 'ignore' : 'inherit', windowsHide: true });
    child.once('error', (error) => reject(new Error(error.code === 'ENOENT'
      ? 'Docker não encontrado. Instale o Docker Desktop ou use a tarefa "Juppi: iniciar interfaces".' : error.message)));
    child.once('exit', (code) => done(code ?? 1));
  });
}
async function main() {
  if (!['up', 'stop', 'status'].includes(action)) throw new Error('Use infra.mjs up, stop ou status.');
  if (action === 'up') {
    if (await docker(['info', '--format', '{{.ServerVersion}}'], true) !== 0) {
      console.log('[Juppi] Iniciando Docker Desktop...');
      if (await docker(['desktop', 'start', '--timeout', '120']) !== 0
        || await docker(['info', '--format', '{{.ServerVersion}}'], true) !== 0) {
        throw new Error('O motor do Docker não ficou disponível. Abra o Docker Desktop e tente novamente. Para backend remoto, use npm run dev:clients.');
      }
    }
    console.log('[Juppi] Iniciando backend e serviços do Compose; a primeira execução pode baixar imagens e compilar o Java.');
    process.exitCode = await docker([...compose, 'up', '--detach', '--build', '--wait', '--wait-timeout', '120']);
  } else if (action === 'stop') {
    process.exitCode = await docker([...compose, 'stop']);
    if (process.exitCode === 0) console.log('[Juppi] Contêineres parados. Os volumes do banco foram preservados.');
  } else process.exitCode = await docker([...compose, 'ps']);
}
main().catch((error) => { console.error(`[Juppi] ${error.message}`); process.exitCode = 1; });
