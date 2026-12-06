import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
async function install(folder, name) {
  console.log(`[Juppi] Instalando dependências de ${name} a partir do lockfile...`);
  const command = process.platform === 'win32' ? 'cmd.exe' : 'npm';
  const args = process.platform === 'win32' ? ['/d', '/s', '/c', 'npm.cmd ci'] : ['ci'];
  await new Promise((done, reject) => {
    const child = spawn(command, args, { cwd: resolve(root, folder), stdio: 'inherit', windowsHide: true });
    child.once('error', reject);
    child.once('exit', (code) => code === 0 ? done() : reject(new Error(`A instalação de ${name} terminou com código ${code}.`)));
  });
}
try {
  await install('.', 'BFF/web');
  await install('packages/mobile', 'mobile');
  console.log('[Juppi] Dependências prontas. Use Ctrl+Shift+B no VS Code ou npm run dev:all.');
} catch (error) {
  console.error(`[Juppi] ${error.message}`);
  process.exitCode = 1;
}
