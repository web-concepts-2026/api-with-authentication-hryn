function createProductsHandler(config) {
  return async function (request, reply) {
    const query = new URLSearchParams(request.query);

    try {
      const response = await fetch(config.apiUrl + '/products?' + query, {
        signal: AbortSignal.timeout(10000)
      });
      if (!response.ok) {
        throw new Error('External API returned ' + response.status);
      }
      return await response.json();
    } catch (error) {
      console.error(error.message);
      return reply.code(502).send({ error: 'External API is unavailable' });
    }
  };
}

module.exports = { createProductsHandler };
