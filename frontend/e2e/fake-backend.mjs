// Minimal stand-in for the Spring backend's /api/v1/auth, used only by the Playwright tests.
// Same contract: JSON bodies, ProblemDetail errors with "code", refresh token rotation.
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';

const PORT = Number(process.env.FAKE_BACKEND_PORT ?? 8099);
const PASSWORD = 'correct-password';
const TAKEN_EMAIL = 'taken@example.com';

const validRefreshTokens = new Set();
let refreshCalls = 0;

function sendJson(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json' });
  response.end(body === undefined ? undefined : JSON.stringify(body));
}

function sendProblem(response, status, code) {
  sendJson(response, status, { status, title: 'Error', code });
}

function issueTokens() {
  const refreshToken = `refresh-${randomUUID()}`;
  validRefreshTokens.add(refreshToken);
  return {
    tokenType: 'Bearer',
    accessToken: `access-${randomUUID()}`,
    expiresIn: 900,
    refreshToken,
  };
}

async function readJson(request) {
  let rawBody = '';
  for await (const chunk of request) rawBody += chunk;
  return rawBody ? JSON.parse(rawBody) : {};
}

const routes = {
  'GET /health': (_body, response) => sendJson(response, 200, { status: 'UP' }),

  'POST /api/v1/auth/register': (body, response) => {
    if (body.email === TAKEN_EMAIL) return sendProblem(response, 409, 'EMAIL_ALREADY_REGISTERED');
    sendJson(response, 201, { id: randomUUID(), email: body.email, displayName: body.displayName });
  },

  'POST /api/v1/auth/login': (body, response) => {
    if (body.password !== PASSWORD) return sendProblem(response, 401, 'INVALID_CREDENTIALS');
    sendJson(response, 200, issueTokens());
  },

  'POST /api/v1/auth/refresh': (body, response) => {
    refreshCalls += 1;
    if (!validRefreshTokens.delete(body.refreshToken)) {
      return sendProblem(response, 401, 'INVALID_REFRESH_TOKEN');
    }
    sendJson(response, 200, issueTokens());
  },

  'POST /api/v1/auth/logout': (body, response) => {
    validRefreshTokens.delete(body.refreshToken);
    sendJson(response, 204);
  },

  // Test controls: they do not exist in the real backend.
  'POST /__test/expire-sessions': (_body, response) => {
    validRefreshTokens.clear();
    sendJson(response, 204);
  },
  'GET /__test/stats': (_body, response) => sendJson(response, 200, { refreshCalls }),
};

createServer(async (request, response) => {
  const handleRoute = routes[`${request.method} ${new URL(request.url, 'http://x').pathname}`];
  if (!handleRoute) return sendProblem(response, 404, 'NOT_FOUND');
  try {
    handleRoute(await readJson(request), response);
  } catch {
    sendProblem(response, 400, 'VALIDATION_ERROR');
  }
}).listen(PORT, () => console.log(`Fake backend on http://localhost:${PORT}`));
