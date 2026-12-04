import { afterEach, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { buildApp } from '../src/app.js';
import { signToken } from '../src/jwt.js';

const NOW = 1_700_000_000;
const config = {
  authLogin: 'alice',
  authPassword: 'test-password',
  jwtSecret: 'unit-test-secret',
  apiBaseUrl: 'https://external.test/v1',
  apiKey: '',
};

const bearer = (exp = NOW + 900) => ({
  authorization: `Bearer ${signToken({ login: 'alice', iat: NOW, exp }, config.jwtSecret)}`,
});

let app;
beforeEach(() => {
  app = buildApp({ config, now: () => NOW });
});
// app.inject() sends requests without opening a port.
afterEach(() => app.close());

// t.mock restores the original fetch automatically when the test ends.
const stubFetch = (t, implementation) => t.mock.method(globalThis, 'fetch', implementation);

describe('GET /api/products', () => {
  test('returns the external API response', async (t) => {
    const fetchStub = stubFetch(t, async () => Response.json([{ id: 1 }]));

    const response = await app.inject({ url: '/api/products', headers: bearer() });

    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.json(), [{ id: 1 }]);
    assert.equal(fetchStub.mock.callCount(), 1);
  });

  test('forwards page, limit and search, and nothing else', async (t) => {
    const fetchStub = stubFetch(t, async () => Response.json([]));

    await app.inject({ url: '/api/products?page=2&limit=10&search=red%20car&evil=1', headers: bearer() });

    const url = fetchStub.mock.calls[0].arguments[0];
    assert.equal(url.origin + url.pathname, 'https://external.test/v1/products');
    assert.deepEqual(Object.fromEntries(url.searchParams), { page: '2', limit: '10', search: 'red car' });
  });

  const unauthorized = {
    'no header': {},
    'another scheme': { authorization: 'Basic abc' },
    'no token': { authorization: 'Bearer' },
    'a malformed token': { authorization: 'Bearer abc' },
    'an extra part': { authorization: `${bearer().authorization} extra` },
    'an expired token': bearer(NOW - 1),
  };

  for (const [name, headers] of Object.entries(unauthorized)) {
    test(`responds 401 to ${name} without calling the external API`, async (t) => {
      const fetchStub = stubFetch(t, async () => Response.json([]));

      const response = await app.inject({ url: '/api/products', headers });

      assert.equal(response.statusCode, 401);
      assert.equal(typeof response.json().error, 'string');
      assert.equal(fetchStub.mock.callCount(), 0);
    });
  }

  const failures = {
    'the network fails': async () => {
      throw new TypeError('fetch failed');
    },
    'the external API returns 500': async () => new Response('boom', { status: 500 }),
    'the external API returns invalid JSON': async () => new Response('<html>'),
  };

  for (const [name, implementation] of Object.entries(failures)) {
    test(`responds 502 when ${name}`, async (t) => {
      stubFetch(t, implementation);

      const response = await app.inject({ url: '/api/products', headers: bearer() });

      assert.equal(response.statusCode, 502);
      assert.equal(typeof response.json().error, 'string');
    });
  }

  test('protects unknown /api paths too', async () => {
    assert.equal((await app.inject('/api/unknown')).statusCode, 401);
    assert.equal((await app.inject({ url: '/api/unknown', headers: bearer() })).statusCode, 404);
  });
});

describe('POST /auth', () => {
  const auth = (payload, headers) => app.inject({ method: 'POST', url: '/auth', payload, headers });

  test('returns a token that opens /api and lives for 15 minutes', async (t) => {
    stubFetch(t, async () => Response.json([]));

    const response = await auth({ login: 'alice', password: 'test-password' });
    assert.equal(response.statusCode, 200);
    const { token } = response.json();
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url'));
    assert.deepEqual(payload, { login: 'alice', iat: NOW, exp: NOW + 900 });

    const items = await app.inject({ url: '/api/products', headers: { authorization: `Bearer ${token}` } });
    assert.equal(items.statusCode, 200);
  });

  test('responds 401 to wrong or broken credentials', async () => {
    const bodies = [
      { login: 'alice', password: 'wrong' },
      { login: 'bob', password: 'test-password' },
      { login: 'alice' },
      { login: 1, password: 2 },
      undefined,
    ];
    for (const body of bodies) {
      assert.equal((await auth(body)).statusCode, 401, JSON.stringify(body));
    }
    assert.equal((await auth('{broken', { 'content-type': 'application/json' })).statusCode, 401);
  });
});
