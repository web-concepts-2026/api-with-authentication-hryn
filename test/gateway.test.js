const test = require('node:test');
const assert = require('node:assert');
const { buildApp } = require('../app');
const { signToken } = require('../jwt');

const config = {
  login: 'vlad',
  password: 'qwerty',
  jwtSecret: 'test-secret',
  apiUrl: 'http://external.test/api'
};

const products = {
  data: [{ id: 1, name: 'Laptop' }],
  pagination: { page: 2, totalPages: 6 }
};

function bearer(secret, lifetime) {
  const now = Math.floor(Date.now() / 1000);
  return 'Bearer ' + signToken({ login: 'vlad', iat: now, exp: now + lifetime }, secret);
}

function mockFetch(t, implementation) {
  const mock = t.mock.method(globalThis, 'fetch', implementation);
  t.mock.method(console, 'error', () => {});
  return mock.mock;
}

function getProducts(authorization, url = '/api/products') {
  const headers = authorization ? { authorization } : {};
  return buildApp(config).inject({ url, headers });
}

test('serves the page without a token', async () => {
  const response = await buildApp(config).inject('/');
  assert.strictEqual(response.statusCode, 200);
  assert.match(response.headers['content-type'], /text\/html/);
});

test('POST /auth returns a token that opens the api', async (t) => {
  mockFetch(t, async () => Response.json(products));
  const response = await buildApp(config).inject({
    method: 'POST',
    url: '/auth',
    payload: { login: 'vlad', password: 'qwerty' }
  });
  assert.strictEqual(response.statusCode, 200);

  const { token } = response.json();
  const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url'));
  assert.strictEqual(payload.login, 'vlad');
  assert.strictEqual(payload.exp - payload.iat, 900);

  const apiResponse = await getProducts('Bearer ' + token);
  assert.strictEqual(apiResponse.statusCode, 200);
});

test('POST /auth returns 401 for wrong credentials', async () => {
  const app = buildApp(config);
  for (const payload of [{ login: 'vlad', password: 'wrong' }, { login: 'bob', password: 'qwerty' }, {}, undefined]) {
    const response = await app.inject({ method: 'POST', url: '/auth', payload });
    assert.strictEqual(response.statusCode, 401);
    assert.ok(response.json().error);
  }
});

test('returns 401 without a valid token and does not call the external api', async (t) => {
  const fetchMock = mockFetch(t, async () => Response.json(products));
  const headers = [
    undefined,
    'Bearer',
    'Bearer abc',
    'Bearer a.b.c',
    bearer(config.jwtSecret, 900).replace('Bearer', 'Basic'),
    bearer('other-secret', 900),
    bearer(config.jwtSecret, -1)
  ];

  for (const header of headers) {
    const response = await getProducts(header);
    assert.strictEqual(response.statusCode, 401);
    assert.ok(response.json().error);
  }
  assert.strictEqual(fetchMock.callCount(), 0);
});

test('protects unknown api routes', async () => {
  const response = await getProducts(undefined, '/api/unknown');
  assert.strictEqual(response.statusCode, 401);
});

test('forwards the query and returns data from the external api', async (t) => {
  const fetchMock = mockFetch(t, async () => Response.json(products));
  const response = await getProducts(bearer(config.jwtSecret, 900), '/api/products?page=2&limit=10&search=lap%20top');

  assert.strictEqual(response.statusCode, 200);
  assert.deepStrictEqual(response.json(), products);

  const url = new URL(fetchMock.calls[0].arguments[0]);
  assert.strictEqual(url.origin + url.pathname, 'http://external.test/api/products');
  assert.deepStrictEqual(Object.fromEntries(url.searchParams), { page: '2', limit: '10', search: 'lap top' });
});

test('returns 502 when the external api is unavailable', async (t) => {
  mockFetch(t, async () => {
    throw new Error('network error');
  });
  const response = await getProducts(bearer(config.jwtSecret, 900));
  assert.strictEqual(response.statusCode, 502);
  assert.ok(response.json().error);
});

test('returns 502 when the external api returns an error', async (t) => {
  mockFetch(t, async () => new Response('error', { status: 500 }));
  const response = await getProducts(bearer(config.jwtSecret, 900));
  assert.strictEqual(response.statusCode, 502);
});

test('returns 502 when the external api returns invalid json', async (t) => {
  mockFetch(t, async () => new Response('<html>'));
  const response = await getProducts(bearer(config.jwtSecret, 900));
  assert.strictEqual(response.statusCode, 502);
});
