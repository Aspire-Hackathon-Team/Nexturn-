import assert from 'node:assert/strict';
import { createServer, type IncomingMessage } from 'node:http';
import { after, beforeEach, test } from 'node:test';

const store = new Map<string, string>();
Object.assign(globalThis, {
  localStorage: {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value),
    removeItem: (key: string) => store.delete(key),
  },
});

/** A small stand-in for the API: every refresh token works once, like on the real server. */
const server = { access: 'a1', refresh: 'r1', refreshes: 0, refuseRefresh: false, posts: 0 };
const body = async (request: IncomingMessage) => {
  let text = '';
  for await (const chunk of request) text += chunk;
  return JSON.parse(text || '{}');
};
const http = createServer(async (request, response) => {
  const reply = (status: number, data: unknown) => {
    response.writeHead(status, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify(data));
  };
  const sent = await body(request);
  if (request.url === '/auth/refresh/') {
    server.refreshes += 1;
    if (server.refuseRefresh || sent.refresh !== server.refresh) {
      return reply(401, { error: { code: 'token_not_valid', message: 'Please sign in again.', fields: {} } });
    }
    server.access = `a${server.refreshes + 1}`;
    server.refresh = `r${server.refreshes + 1}`;
    return reply(200, { access: server.access, refresh: server.refresh });
  }
  if (request.headers.authorization !== `Bearer ${server.access}`) {
    return reply(401, { error: { code: 'not_authenticated', message: 'Please sign in.', fields: {} } });
  }
  if (request.method === 'POST') server.posts += 1;
  if (request.url === '/taken/') {
    return reply(409, { error: { code: 'slot_unavailable', message: 'This time is taken.', fields: {} } });
  }
  if (request.url === '/invalid/') {
    return reply(400, { error: { code: 'validation_error', message: 'Please check.', fields: { phone: ['Wrong number.'] } } });
  }
  return reply(200, { ok: true });
});
await new Promise<void>((resolve) => http.listen(0, '127.0.0.1', resolve));
const { port } = http.address() as { port: number };

const { http: axiosClient, api } = await import('../src/api/client.ts');
const { startSession, endSession, getRefreshToken, useSession } = await import('../src/api/session.ts');
const { errorText, fieldErrors } = await import('../src/api/errors.ts');
const { default: axios } = await import('axios');
axiosClient.defaults.baseURL = `http://127.0.0.1:${port}/`;
// refreshSession() builds its own address, so send it to the test server too.
axios.interceptors.request.use((config) => {
  config.url = config.url?.replace('http://localhost:8000/api/v1', `http://127.0.0.1:${port}`);
  return config;
});

after(() => {
  http.close();
  http.closeAllConnections();
});
beforeEach(() => {
  endSession();
  Object.assign(server, { access: 'a1', refresh: 'r1', refreshes: 0, refuseRefresh: false, posts: 0 });
});

test('several expired requests cause one refresh, and all succeed', async () => {
  startSession({ access: 'expired', refresh: 'r1' }, 1);
  const replies = await Promise.all([api.get('one/'), api.get('two/'), api.post('three/', {})]);
  assert.deepEqual(replies, [{ ok: true }, { ok: true }, { ok: true }]);
  assert.equal(server.refreshes, 1);
  assert.equal(server.posts, 1);
  assert.equal(getRefreshToken(), 'r2');
});

test('a refused refresh token signs out', async () => {
  startSession({ access: 'expired', refresh: 'r1' }, 1);
  server.refuseRefresh = true;
  await assert.rejects(api.get('one/'));
  assert.equal(useSession.getState().signedIn, false);
  assert.equal(getRefreshToken(), null);
});

test('errors carry the code, the message and the fields of the API', async () => {
  startSession({ access: 'a1', refresh: 'r1' }, 1);
  const taken = await api.post('taken/', {}).catch((error) => error);
  assert.equal(taken.status, 409);
  assert.equal(taken.code, 'slot_unavailable');
  assert.equal(errorText(taken), 'This time is taken.');
  const invalid = await api.post('invalid/', {}).catch((error) => error);
  assert.deepEqual(fieldErrors(invalid), { phone: 'Wrong number.' });
});
