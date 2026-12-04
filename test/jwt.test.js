import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { signToken, verifyToken, JwtError } from '../src/jwt.js';

const SECRET = 'unit-test-secret';
const NOW = 1_700_000_000;
const PAYLOAD = { login: 'alice', iat: NOW, exp: NOW + 900 };

// Builds a correctly signed token from arbitrary raw parts.
function forge(header, payload, secret = SECRET) {
  const data = [header, payload].map((part) => Buffer.from(part).toString('base64url')).join('.');
  return `${data}.${createHmac('sha256', secret).update(data).digest('base64url')}`;
}

const rejects = (token, message, now = NOW) =>
  assert.throws(() => verifyToken(token, SECRET, now), { name: 'JwtError', message });

describe('signToken', () => {
  test('creates three base64url parts', () => {
    assert.match(signToken(PAYLOAD, SECRET), /^[\w-]+\.[\w-]+\.[\w-]+$/);
  });

  test('is deterministic for the same input', () => {
    assert.equal(signToken(PAYLOAD, SECRET), signToken(PAYLOAD, SECRET));
  });
});

describe('verifyToken', () => {
  test('returns the payload of a valid token', () => {
    assert.deepEqual(verifyToken(signToken(PAYLOAD, SECRET), SECRET, NOW), PAYLOAD);
  });

  test('accepts a token one second before it expires', () => {
    assert.doesNotThrow(() => verifyToken(signToken(PAYLOAD, SECRET), SECRET, PAYLOAD.exp - 1));
  });

  test('rejects a token at the moment it expires', () => {
    rejects(signToken(PAYLOAD, SECRET), 'Token expired', PAYLOAD.exp);
  });

  test('rejects a token signed with another secret', () => {
    rejects(signToken(PAYLOAD, 'other-secret'), 'Invalid signature');
  });

  test('rejects a changed payload', () => {
    const [header, , signature] = signToken(PAYLOAD, SECRET).split('.');
    const changed = Buffer.from(JSON.stringify({ ...PAYLOAD, login: 'bob' })).toString('base64url');
    rejects(`${header}.${changed}.${signature}`, 'Invalid signature');
  });

  test('rejects a shortened signature', () => {
    rejects(signToken(PAYLOAD, SECRET).slice(0, -2), 'Invalid signature');
  });

  test('rejects malformed tokens', () => {
    for (const token of [undefined, null, 42, '', 'abc', 'a.b', 'a.b.c.d', 'a..c', 'ї.b.c']) {
      assert.throws(() => verifyToken(token, SECRET, NOW), JwtError, `token: ${token}`);
    }
  });

  test('rejects signed parts that are not JSON objects', () => {
    rejects(forge('{"alg":"HS256"}', 'not json'), 'Malformed token');
    rejects(forge('{"alg":"HS256"}', 'null'), 'Malformed token');
    rejects(forge('[]', JSON.stringify(PAYLOAD)), 'Malformed token');
  });

  test('rejects another algorithm in the header', () => {
    rejects(forge('{"alg":"none"}', JSON.stringify(PAYLOAD)), 'Unsupported algorithm');
  });

  test('rejects a payload without a numeric exp', () => {
    rejects(signToken({ login: 'alice' }, SECRET), 'Token has no expiration time');
    rejects(signToken({ exp: 'tomorrow' }, SECRET), 'Token has no expiration time');
  });
});
