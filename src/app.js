import { fileURLToPath } from 'node:url';
import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import { registerAuthRoute, createAuthHook } from './auth.js';
import { registerGatewayRoutes } from './gateway.js';

const currentTimeInSeconds = () => Math.floor(Date.now() / 1000);

export function buildApp({ config, now = currentTimeInSeconds, logger = false }) {
  const app = Fastify({ logger });

  app.register(fastifyStatic, {
    root: fileURLToPath(new URL('../public/', import.meta.url)),
  });

  registerAuthRoute(app, { config, now });

  // Everything registered in this scope lives under /api and goes through the token hook.
  app.register(
    async (api) => {
      api.addHook('onRequest', createAuthHook({ config, now }));
      registerGatewayRoutes(api, { config });
      // Unknown /api/* paths also require a token before they answer 404.
      api.all('/*', async (request, reply) => reply.code(404).send({ error: 'Not found' }));
    },
    { prefix: '/api' },
  );

  return app;
}
