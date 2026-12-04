// Hand-written proxy: the browser calls /api/..., the server calls the external API.
const FORWARDED_PARAMS = ['page', 'limit', 'search'];
export const UPSTREAM_TIMEOUT_MS = 5000;

export function buildUpstreamUrl(baseUrl, path, query = {}) {
  const url = new URL(`${baseUrl}${path}`);
  for (const name of FORWARDED_PARAMS) {
    const value = query[name];
    if (typeof value === 'string' && value !== '') {
      url.searchParams.set(name, value);
    }
  }
  return url;
}

export function registerGatewayRoutes(api, { config }) {
  async function proxy(request, reply, path) {
    const url = buildUpstreamUrl(config.apiBaseUrl, path, request.query);
    const headers = { accept: 'application/json' };
    if (config.apiKey) headers['x-api-key'] = config.apiKey;

    try {
      const response = await fetch(url, {
        headers,
        signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      });
      if (!response.ok) {
        request.log.warn({ status: response.status }, 'External API returned an error');
        return reply.code(502).send({ error: 'External API returned an error' });
      }
      return await response.json();
    } catch (error) {
      request.log.warn({ err: error }, 'External API is unavailable');
      return reply.code(502).send({ error: 'External API is unavailable' });
    }
  }

  api.get('/products', (request, reply) => proxy(request, reply, '/products'));
}
