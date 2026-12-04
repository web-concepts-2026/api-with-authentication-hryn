import { createHash, timingSafeEqual } from 'node:crypto';
import { signToken, verifyToken, JwtError } from './jwt.js';

export const TOKEN_LIFETIME_SECONDS = 15 * 60;

// Hashing first gives buffers of equal length, which timingSafeEqual requires.
function safeEqual(a, b) {
  const hash = (value) => createHash('sha256').update(value).digest();
  return timingSafeEqual(hash(a), hash(b));
}

export function registerAuthRoute(app, { config, now }) {
  const reject = (reply) => reply.code(401).send({ error: 'Invalid login or password' });

  app.route({
    method: 'POST',
    url: '/auth',
    // A body that cannot be parsed is also a failed login.
    errorHandler: (error, request, reply) => {
      if (error.statusCode >= 400 && error.statusCode < 500) return reject(reply);
      throw error;
    },
    handler: async (request, reply) => {
      const { login, password } = request.body ?? {};
      if (typeof login !== 'string' || typeof password !== 'string') return reject(reply);

      const loginMatches = safeEqual(login, config.authLogin);
      const passwordMatches = safeEqual(password, config.authPassword);
      if (!loginMatches || !passwordMatches) return reject(reply);

      const iat = now();
      const token = signToken({ login, iat, exp: iat + TOKEN_LIFETIME_SECONDS }, config.jwtSecret);
      return { token };
    },
  });
}

export function createAuthHook({ config, now }) {
  return async function verifyBearerToken(request, reply) {
    const [scheme, token, ...rest] = (request.headers.authorization ?? '').split(' ');
    if (scheme !== 'Bearer' || !token || rest.length > 0) {
      return reply.code(401).send({ error: 'Missing or malformed Authorization header' });
    }

    try {
      request.user = verifyToken(token, config.jwtSecret, now());
    } catch (error) {
      if (!(error instanceof JwtError)) throw error;
      return reply.code(401).send({ error: error.message });
    }
  };
}
