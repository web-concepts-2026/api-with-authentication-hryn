// Minimal HS256 JSON Web Tokens. Pure functions: the result depends only on the arguments.
import { createHmac, timingSafeEqual } from 'node:crypto';

const HEADER = { alg: 'HS256', typ: 'JWT' };

export class JwtError extends Error {
  constructor(message) {
    super(message);
    this.name = 'JwtError';
  }
}

function encodePart(value) {
  return Buffer.from(JSON.stringify(value), 'utf8').toString('base64url');
}

function decodePart(part) {
  let value;
  try {
    value = JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));
  } catch {
    throw new JwtError('Malformed token');
  }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new JwtError('Malformed token');
  }
  return value;
}

function createSignature(data, secret) {
  return createHmac('sha256', secret).update(data).digest('base64url');
}

export function signToken(payload, secret) {
  const data = `${encodePart(HEADER)}.${encodePart(payload)}`;
  return `${data}.${createSignature(data, secret)}`;
}

export function verifyToken(token, secret, nowInSeconds) {
  if (typeof token !== 'string') {
    throw new JwtError('Malformed token');
  }

  const parts = token.split('.');
  if (parts.length !== 3 || parts.some((part) => !/^[A-Za-z0-9_-]+$/.test(part))) {
    throw new JwtError('Malformed token');
  }

  const [headerPart, payloadPart, signature] = parts;
  const expected = Buffer.from(createSignature(`${headerPart}.${payloadPart}`, secret));
  const received = Buffer.from(signature);
  // timingSafeEqual throws on different lengths, so the length is checked first.
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
    throw new JwtError('Invalid signature');
  }

  if (decodePart(headerPart).alg !== HEADER.alg) {
    throw new JwtError('Unsupported algorithm');
  }

  const payload = decodePart(payloadPart);
  if (!Number.isFinite(payload.exp)) {
    throw new JwtError('Token has no expiration time');
  }
  if (nowInSeconds >= payload.exp) {
    throw new JwtError('Token expired');
  }

  return payload;
}
