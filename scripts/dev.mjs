import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createConnection, createServer } from 'node:net';
import { networkInterfaces } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const flags = new Set(process.argv.slice(2));
const allowed = new Set(['--all', '--mobile', '--mobile-only', '--offline', '--help']);
const children = new Set();
let stopping = false;

async function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  console.log('\n[Juppi] Encerrando os processos iniciados por este comando...');
  await Promise.allSettled([...children].map((child) => new Promise((done) => {
    if (!child.pid || child.exitCode !== null || child.signalCode !== null) return done();
    if (process.platform === 'win32') {
      // Inclui os descendentes do Node --watch e do Metro.
      const killer = spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true });
      killer.once('error', () => { child.kill(); done(); });
      killer.once('exit', done);
    } else {
      try { process.kill(-child.pid, 'SIGTERM'); } catch { /* O processo já encerrou. */ }
      const force = setTimeout(() => {
        try { process.kill(-child.pid, 'SIGKILL'); } catch { /* O grupo já encerrou. */ }
      }, 3000);
      force.unref();
      child.once('exit', () => { clearTimeout(force); done(); });
    }
  })));
}
process.on('SIGINT', () => { void stop(); });
process.on('SIGTERM', () => { void stop(); });

function launch(args, cwd, interactive = false, extraEnv = {}) {
  const child = spawn(process.execPath, args, {
    cwd, stdio: [interactive ? 'inherit' : 'ignore', 'inherit', 'inherit'],
    env: { ...process.env, ...extraEnv },
    detached: process.platform !== 'win32', windowsHide: true,
  });
  children.add(child);
  child.once('exit', () => children.delete(child));
  return child;
}
function cliPath(packageName, packageFolder, relativePath) {
  try {
    return resolve(dirname(require.resolve(`${packageName}/package.json`, { paths: [resolve(root, packageFolder)] })), relativePath);
  } catch {
    throw new Error(`Dependências de ${packageName} ausentes. Execute a tarefa "Juppi: preparar dependências" ou npm run setup.`);
  }
}
async function assertFreePort(name, port) {
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error(`Porta inválida de ${name}.`);
  // No Windows, vincular um endereço curinga pode funcionar mesmo com outro
  // servidor ligado ao loopback. Verifique também conexões IPv4 e IPv6.
  const listening = await Promise.all(['127.0.0.1', '::1'].map((host) => new Promise((done) => {
    const connection = createConnection({ host, port });
    const finish = (value) => { connection.destroy(); done(value); };
    connection.once('connect', () => finish(true));
    connection.once('error', () => finish(false));
    connection.setTimeout(1000, () => finish(false));
  })));
  if (listening.some(Boolean)) throw new Error(`${name}: porta ${port} ocupada. Encerre a execução anterior desse serviço e tente novamente.`);
  await new Promise((done, reject) => {
    const socket = createServer();
    socket.once('error', (error) => reject(new Error(error.code === 'EADDRINUSE'
      ? `${name}: porta ${port} ocupada. Encerre a execução anterior desse serviço e tente novamente.`
      : `${name}: não foi possível verificar a porta ${port} (${error.message}).`)));
    socket.listen({ host: '0.0.0.0', port, exclusive: true }, () => socket.close(done));
  });
}
async function main() {
  for (const flag of flags) if (!allowed.has(flag)) throw new Error(`Opção desconhecida: ${flag}. Use --help.`);
  if (flags.has('--help')) {
    console.log('Juppi: npm run dev (BFF/web), dev:clients (+mobile), dev:all (+Docker), dev:mobile (somente Expo).\nUse --offline para iniciar o Expo sem consultas externas.');
    return;
  }
  const mobileOnly = flags.has('--mobile-only');
  if (mobileOnly && (flags.has('--all') || flags.has('--mobile'))) throw new Error('Use --mobile-only separadamente de --all e --mobile.');
  const withMobile = mobileOnly || flags.has('--mobile') || flags.has('--all');
  const addresses=Object.entries(networkInterfaces()).flatMap(([name, entries])=>(entries??[]).filter(address=>address.family==='IPv4'&&!address.internal).map(address=>({name,address:address.address})));
  const lanAddress=(addresses.find(item=>/wi-?fi|wlan/i.test(item.name))??addresses.find(item=>/ethernet/i.test(item.name))??addresses[0])?.address??'127.0.0.1';
  const jobs = [];
  if (!mobileOnly) {
    const bffDir = resolve(root, 'packages/shared/bff');
    const envPath = resolve(bffDir, '.env');
    const env = existsSync(envPath) ? parseEnv(readFileSync(envPath, 'utf8')) : {};
    const port = Number(process.env.BFF_PORT ?? env.BFF_PORT ?? '3333');
    jobs.push({ name: 'BFF', port, url: `http://127.0.0.1:${port}`, cwd: bffDir,
      args: ['--watch', '--env-file-if-exists=.env', 'src/server.ts'] });
    jobs.push({ name: 'Web', port: 5173, url: 'http://localhost:5173', cwd: resolve(root, 'packages/web'), env:{VITE_EXPO_GO_URL:process.env.VITE_EXPO_GO_URL??`exp://${lanAddress}:8082`},
      args: [cliPath('vite', 'packages/web', 'bin/vite.js')] });
  }
  if (withMobile) jobs.push({ name: 'Mobile (Expo)', port: 8082, url: 'http://localhost:8082', cwd: resolve(root, 'packages/mobile'), env:{REACT_NATIVE_PACKAGER_HOSTNAME:process.env.REACT_NATIVE_PACKAGER_HOSTNAME??lanAddress},
    args: [cliPath('expo', 'packages/mobile', 'bin/cli'), 'start', '--port', '8082', ...(flags.has('--offline') ? ['--offline'] : [])], interactive: true });
  await Promise.all(jobs.map(({ name, port }) => assertFreePort(name, port)));
  if (stopping) return;
  if (flags.has('--all')) {
    const infra = launch([resolve(root, 'scripts/infra.mjs'), 'up'], root);
    await new Promise((done, reject) => {
      infra.once('error', reject);
      infra.once('exit', (code) => code === 0 || stopping ? done() : reject(new Error('A infraestrutura não iniciou. Consulte o erro do Docker acima.')));
    });
  }
  if (stopping) return;
  console.log('\n[Juppi] Iniciando o ambiente de desenvolvimento:');
  for (const job of jobs) console.log(`  ${job.name}: ${job.url}`);
  console.log('Ctrl+C encerra estes processos. Para parar os contêineres, use npm run infra:stop.\n');
  for (const job of jobs) {
    const child = launch(job.args, job.cwd, job.interactive, job.env);
    child.once('error', (error) => { console.error(`[Juppi] ${job.name}: ${error.message}`); void stop(1); });
    child.once('exit', (code, signal) => {
      if (!stopping) {
        console.log(`[Juppi] ${job.name} encerrou${signal ? ` (${signal})` : ` com código ${code}`}.`);
        void stop(code ?? 1);
      }
    });
  }
}
main().catch((error) => { console.error(`[Juppi] ${error.message}`); void stop(1); });
