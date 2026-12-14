const test = require('node:test');
const assert = require('node:assert');
const { signToken, verifyToken } = require('../jwt');

const SECRET = 'test-secret';
const NOW = 1000;
const payload = { login: 'vlad', iat: NOW, exp: NOW + 900 };

test('returns payload for a valid token', () => {
  const token = signToken(payload, SECRET);
  assert.deepStrictEqual(verifyToken(token, SECRET, NOW), payload);
});

test('creates a standard HS256 token', () => {
  const token = signToken({ sub: '1234567890', name: 'John Doe', iat: 1516239022 }, 'your-256-bit-secret');
  assert.strictEqual(
    token,
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'
  );
});

test('rejects an expired token', () => {
  const token = signToken(payload, SECRET);
  assert.ok(verifyToken(token, SECRET, payload.exp - 1));
  assert.strictEqual(verifyToken(token, SECRET, payload.exp), null);
  assert.strictEqual(verifyToken(token, SECRET, payload.exp + 1), null);
});

test('rejects a token without exp', () => {
  const token = signToken({ login: 'vlad' }, SECRET);
  assert.strictEqual(verifyToken(token, SECRET, NOW), null);
});

test('rejects a token signed with another secret', () => {
  const token = signToken(payload, 'other-secret');
  assert.strictEqual(verifyToken(token, SECRET, NOW), null);
});

test('rejects a changed payload', () => {
  const parts = signToken(payload, SECRET).split('.');
  parts[1] = Buffer.from(JSON.stringify({ ...payload, login: 'admin' })).toString('base64url');
  assert.strictEqual(verifyToken(parts.join('.'), SECRET, NOW), null);
});

test('rejects malformed tokens', () => {
  for (const token of ['', 'abc', 'a.b', 'a.b.c', 'a.b.c.d', '..']) {
    assert.strictEqual(verifyToken(token, SECRET, NOW), null);
  }
});
