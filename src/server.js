import { buildApp } from './app.js';
import { loadConfig } from './config.js';

try {
  const config = loadConfig(process.env);
  const app = buildApp({ config, logger: true });
  await app.listen({ port: config.port });
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
