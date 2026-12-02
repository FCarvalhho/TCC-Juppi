import test from 'node:test';
import assert from 'node:assert/strict';
import { createApiClient, ApiClientError } from '../src/lib/apiClient.ts';

test('cliente usa cookie e envia CSRF somente nas escritas', async () => {
  const calls: RequestInit[] = [];
  const transport: typeof fetch = async (_url, init) => { calls.push(init!); return Response.json({ data: { ok: true }, meta: { mode: 'demo', requestId: 'test' } }); };
  const client = createApiClient('/api/v1/web', transport);
  client.setCsrfToken('csrf-demo');
  await client.request('/dashboard');
  await client.request('/venues/arena', { method: 'PATCH', body: { name: 'Arena' } });
  assert.equal(calls[0].credentials, 'include');
  assert.equal((calls[0].headers as Record<string, string>)['X-CSRF-Token'], undefined);
  assert.equal((calls[1].headers as Record<string, string>)['X-CSRF-Token'], 'csrf-demo');
  assert.equal((calls[1].headers as Record<string, string>).Authorization, undefined);
  client.setCsrfToken(null);
  await client.request('/auth/login', { method: 'POST', body: {} });
  assert.equal((calls[2].headers as Record<string, string>)['X-CSRF-Token'], undefined);
});
test('erros do serviço preservam mensagem, código e status', async () => {
  const client = createApiClient('/api', async () => Response.json({ error: { code: 'FORBIDDEN', message: 'Acesso negado.' } }, { status: 403 }));
  await assert.rejects(client.request('/admin'), (error) => error instanceof ApiClientError && error.status === 403 && error.code === 'FORBIDDEN' && error.message === 'Acesso negado.');
});
test('rede e respostas inválidas são apresentadas como erros; escritas não são repetidas', async () => {
  let count = 0;
  const offline = createApiClient('/api', async () => { count++; throw new TypeError('Failed to fetch'); });
  await assert.rejects(offline.request('/booking', { method: 'POST', body: {} }), (error) => error instanceof ApiClientError && error.code === 'NETWORK_ERROR');
  assert.equal(count, 1);
  const invalid = createApiClient('/api', async () => new Response('<html>erro</html>', { status: 502 }));
  await assert.rejects(invalid.request('/venues'), (error) => error instanceof ApiClientError && error.code === 'INVALID_RESPONSE');
});
