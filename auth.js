const { signToken } = require('./jwt');

const TOKEN_LIFETIME = 15 * 60;

function getNow() {
  return Math.floor(Date.now() / 1000);
}

function createLoginHandler(config) {
  return async function (request, reply) {
    const { login, password } = request.body || {};

    if (login !== config.login || password !== config.password) {
      return reply.code(401).send({ error: 'Wrong login or password' });
    }

    const iat = getNow();
    const token = signToken({ login, iat, exp: iat + TOKEN_LIFETIME }, config.jwtSecret);
    return { token };
  };
}

module.exports = { createLoginHandler };
