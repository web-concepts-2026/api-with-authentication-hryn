const path = require('node:path');
const fastify = require('fastify');
const fastifyStatic = require('@fastify/static');
const { createLoginHandler } = require('./auth');

function buildApp(config) {
  const app = fastify();

  app.register(fastifyStatic, { root: path.join(__dirname, 'public') });

  app.post('/auth', createLoginHandler(config));

  return app;
}

module.exports = { buildApp };
