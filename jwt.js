const crypto = require('node:crypto');

function encode(data) {
  return Buffer.from(JSON.stringify(data)).toString('base64url');
}

function createSignature(data, secret) {
  return crypto.createHmac('sha256', secret).update(data).digest('base64url');
}

function signToken(payload, secret) {
  const data = encode({ alg: 'HS256', typ: 'JWT' }) + '.' + encode(payload);
  return data + '.' + createSignature(data, secret);
}

function verifyToken(token, secret, nowInSeconds) {
  const parts = token.split('.');
  if (parts.length !== 3) {
    return null;
  }

  const data = parts[0] + '.' + parts[1];
  if (parts[2] !== createSignature(data, secret)) {
    return null;
  }

  const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
  if (!payload.exp || payload.exp <= nowInSeconds) {
    return null;
  }

  return payload;
}

module.exports = { signToken, verifyToken };
