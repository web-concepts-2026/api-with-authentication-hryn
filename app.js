const path = require('node:path');
const fastify = require('fastify');
const fastifyStatic = require('@fastify/static');

function buildApp() {
  const app = fastify();

  app.register(fastifyStatic, { root: path.join(__dirname, 'public') });

  return app;
}

module.exports = { buildApp };
