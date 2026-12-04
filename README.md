# TechShop: API gateway with JWT authentication

A Fastify server that serves the TechShop page, logs the user in with a JWT and proxies
product requests to the external API. The browser talks only to this server.

## Run

Requires Node.js 20.6 or newer.

```bash
npm install
cp .env.example .env
npm start
```

Open http://localhost:3000/ and log in with the demo user from `.env.example`:
login `demo`, password `demo-password`.

These are demo values only. The server reads the credentials from `.env`, which is not
committed, so they can be changed there (restart the server afterwards).

## Environment variables

| Name            | Meaning                                              |
| --------------- | ---------------------------------------------------- |
| `PORT`          | Server port, 3000 by default                         |
| `AUTH_LOGIN`    | Login of the user                                    |
| `AUTH_PASSWORD` | Password of the user                                 |
| `JWT_SECRET`    | Secret that signs the tokens (a long random string)  |
| `API_BASE_URL`  | Base URL of the external API                         |
| `API_KEY`       | Optional key, sent to the external API as `x-api-key` |

A random secret can be generated with
`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.

## Routes

| Route               | Access         | Description                                       |
| ------------------- | -------------- | ------------------------------------------------- |
| static files        | public         | The page from `public/`                           |
| `POST /auth`        | public         | `{ "login", "password" }` → `{ "token" }` or 401  |
| `GET /api/products` | `Bearer` token | Proxy to the external API: `page`, `limit`, `search` |

Tokens live for 15 minutes. A missing or invalid token gives 401 and the external API is not
called. If the external API fails, the gateway answers 502.

## Tests

```bash
npm test
```

The tests use `node:test`. They need no running server and no network: requests are sent with
`app.inject()` and `fetch` is replaced by a stub.

## Structure

```
public/         client: HTML, CSS, JS
src/jwt.js      signToken and verifyToken, pure functions
src/auth.js     POST /auth and the token hook
src/gateway.js  proxy to the external API
src/app.js      Fastify application
src/server.js   entry point
test/           unit tests
```
