const path = require('node:path');
const fastify = require('fastify');
const fastifyStatic = require('@fastify/static');
const { createLoginHandler, createAuthHook } = require('./auth');
const { createProductsHandler } = require('./gateway');

function buildApp(config) {
  const app = fastify();

  app.register(fastifyStatic, { root: path.join(__dirname, 'public') });

  app.post('/auth', createLoginHandler(config));

  app.register(async function (api) {
    api.addHook('onRequest', createAuthHook(config));

    api.get('/products', createProductsHandler(config));

    api.all('/*', function (request, reply) {
      reply.code(404).send({ error: 'Not found' });
    });
  }, { prefix: '/api' });

  return app;
}

module.exports = { buildApp };
