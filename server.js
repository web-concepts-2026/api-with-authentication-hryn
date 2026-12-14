const { buildApp } = require('./app');

const { PORT } = process.env;

const app = buildApp();

const port = Number(PORT) || 3000;

app.listen({ port }).then(function () {
  console.log('http://localhost:' + port);
}).catch(function (error) {
  console.error(error.message);
  process.exit(1);
});
