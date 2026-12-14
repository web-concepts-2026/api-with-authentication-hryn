const { buildApp } = require('./app');

const { PORT, AUTH_LOGIN, AUTH_PASSWORD, JWT_SECRET } = process.env;

if (!AUTH_LOGIN || !AUTH_PASSWORD || !JWT_SECRET) {
  console.error('Fill in AUTH_LOGIN, AUTH_PASSWORD and JWT_SECRET in .env');
  process.exit(1);
}

const app = buildApp({
  login: AUTH_LOGIN,
  password: AUTH_PASSWORD,
  jwtSecret: JWT_SECRET
});

const port = Number(PORT) || 3000;

app.listen({ port }).then(function () {
  console.log('http://localhost:' + port);
}).catch(function (error) {
  console.error(error.message);
  process.exit(1);
});
