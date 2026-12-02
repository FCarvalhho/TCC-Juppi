import type { IncomingMessage } from 'node:http';
import { ApiError, assert } from '../lib/errors.ts';

const MAX_BYTES = 32 * 1024;
export async function readJson(request: IncomingMessage): Promise<unknown> {
  assert(request.headers['content-type']?.split(';')[0].trim() === 'application/json', 415, 'UNSUPPORTED_MEDIA_TYPE', 'Envie o conteúdo como application/json.');
  if (Number(request.headers['content-length']) > MAX_BYTES) {
    request.resume();
    throw new ApiError(413, 'PAYLOAD_TOO_LARGE', 'O conteúdo ultrapassa o limite de 32 KB.');
  }
  const body = await new Promise<string>((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    let settled = false;
    request.on('data', (chunk: Buffer) => {
      if (settled) return;
      size += chunk.length;
      if (size > MAX_BYTES) { settled = true; chunks.length = 0; reject(new ApiError(413, 'PAYLOAD_TOO_LARGE', 'O conteúdo ultrapassa o limite de 32 KB.')); return; }
      chunks.push(chunk);
    });
    request.on('end', () => { if (!settled) { settled = true; resolve(Buffer.concat(chunks).toString('utf8')); } });
    request.on('error', () => { if (!settled) { settled = true; reject(new ApiError(400, 'INVALID_BODY', 'Não foi possível ler o conteúdo enviado.')); } });
    request.on('aborted', () => { if (!settled) { settled = true; reject(new ApiError(400, 'INVALID_BODY', 'O envio foi interrompido.')); } });
  });
  try { return JSON.parse(body) as unknown; }
  catch { throw new ApiError(400, 'INVALID_JSON', 'O conteúdo JSON é inválido.'); }
}
