const REQUIRED = ['AUTH_LOGIN', 'AUTH_PASSWORD', 'JWT_SECRET', 'API_BASE_URL'];

export function loadConfig(env) {
  const missing = REQUIRED.filter((name) => !env[name]);
  if (missing.length > 0) {
    throw new Error(`Missing environment variables: ${missing.join(', ')}`);
  }

  return {
    port: Number(env.PORT) || 3000,
    authLogin: env.AUTH_LOGIN,
    authPassword: env.AUTH_PASSWORD,
    jwtSecret: env.JWT_SECRET,
    apiBaseUrl: env.API_BASE_URL.replace(/\/+$/, ''),
    apiKey: env.API_KEY || '',
  };
}
