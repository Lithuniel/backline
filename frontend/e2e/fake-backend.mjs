import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';

const PORT = Number(process.env.FAKE_BACKEND_PORT ?? 8099);
const PASSWORD = 'correct-password';
const TAKEN_EMAIL = 'taken@example.com';
const KNOWN_BRANDS = ['Fender', 'Gibson', 'Gretsch', 'Ibanez', 'PRS'];

const refreshOwners = new Map();
const accessOwners = new Map();
const equipmentById = new Map();
let refreshCalls = 0;

function sendJson(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json' });
  response.end(body === undefined ? undefined : JSON.stringify(body));
}

function sendProblem(response, status, code, errors) {
  sendJson(response, status, { status, title: 'Error', code, ...(errors ? { errors } : {}) });
}

function issueTokens(email) {
  const accessToken = `access-${randomUUID()}`;
  const refreshToken = `refresh-${randomUUID()}`;
  accessOwners.set(accessToken, email);
  refreshOwners.set(refreshToken, email);
  return { tokenType: 'Bearer', accessToken, expiresIn: 900, refreshToken };
}

async function readJson(request) {
  let rawBody = '';
  for await (const chunk of request) rawBody += chunk;
  return rawBody ? JSON.parse(rawBody) : {};
}

function ownerOf(request) {
  const header = request.headers.authorization ?? '';
  return accessOwners.get(header.replace(/^Bearer /, ''));
}

function summaryOf(equipment) {
  const { id, equipmentType, brand, model, manufactureYear, ownershipStatus, createdAt } =
    equipment;
  return {
    id,
    equipmentType,
    brand,
    model,
    manufactureYear,
    ownershipStatus,
    createdAt,
    coverPhotoId: null,
  };
}

function validationErrors(body) {
  const errors = [];
  if (!body.brand?.trim()) errors.push({ field: 'brand', message: 'must not be blank' });
  if (!body.model?.trim()) errors.push({ field: 'model', message: 'must not be blank' });
  const strings = body.stringDetails?.numberOfStrings;
  if (strings != null && (strings < 1 || strings > 12)) {
    errors.push({ field: 'stringDetails.numberOfStrings', message: 'must be between 1 and 12' });
  }
  return errors;
}

function warningsFor(owner, body, currentId) {
  const repeated = [...equipmentById.values()].some(
    (other) =>
      other.owner === owner &&
      other.id !== currentId &&
      body.serialNumber &&
      other.serialNumber === body.serialNumber &&
      other.brand.toLowerCase() === body.brand.toLowerCase(),
  );
  return repeated ? ['DUPLICATE_SERIAL_NUMBER'] : [];
}

function publicView(equipment, warnings = []) {
  const view = { ...equipment, warnings };
  delete view.owner;
  return view;
}

const MANUAL = { OWNED: ['STOLEN', 'LOST'], STOLEN: ['OWNED'], LOST: ['OWNED'] };

function handleEquipment(method, url, body, owner, response) {
  const match = url.pathname.match(/^\/api\/v1\/equipment(?:\/([^/]+))?(\/status|\/photos)?$/);
  const id = match?.[1];
  const equipment = id ? equipmentById.get(id) : undefined;
  if (id && equipment?.owner !== owner) return sendProblem(response, 404, 'EQUIPMENT_NOT_FOUND');

  if (method === 'GET' && !id) {
    const q = (url.searchParams.get('q') ?? '').toLowerCase();
    const type = url.searchParams.get('type');
    const status = url.searchParams.get('status');
    const page = Number(url.searchParams.get('page') ?? 0);
    const size = Number(url.searchParams.get('size') ?? 20);
    const all = [...equipmentById.values()]
      .filter((item) => item.owner === owner)
      .filter((item) => !type || item.equipmentType === type)
      .filter((item) => !status || item.ownershipStatus === status)
      .filter(
        (item) =>
          !q || `${item.brand} ${item.model} ${item.serialNumber ?? ''}`.toLowerCase().includes(q),
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return sendJson(response, 200, {
      content: all.slice(page * size, page * size + size).map(summaryOf),
      page,
      size,
      totalElements: all.length,
      totalPages: Math.ceil(all.length / size),
    });
  }
  if (method === 'GET' && id && !match[2]) return sendJson(response, 200, publicView(equipment));
  if (method === 'GET' && id && match[2] === '/photos') return sendJson(response, 200, []);

  if (method === 'POST' && !id) {
    const errors = validationErrors(body);
    if (errors.length) return sendProblem(response, 400, 'VALIDATION_ERROR', errors);
    const now = new Date().toISOString();
    const created = {
      ...body,
      id: randomUUID(),
      owner,
      ownershipStatus: 'OWNED',
      version: 0,
      createdAt: now,
      updatedAt: now,
    };
    const warnings = warningsFor(owner, body, created.id);
    equipmentById.set(created.id, created);
    return sendJson(response, 201, publicView(created, warnings));
  }
  if (method === 'PUT' && id && !match[2]) {
    const errors = validationErrors(body);
    if (errors.length) return sendProblem(response, 400, 'VALIDATION_ERROR', errors);
    if (body.version !== equipment.version) return sendProblem(response, 409, 'VERSION_CONFLICT');
    const fields = { ...body };
    delete fields.version;
    const warnings = warningsFor(owner, body, id);
    Object.assign(equipment, fields, {
      version: equipment.version + 1,
      updatedAt: new Date().toISOString(),
    });
    return sendJson(response, 200, publicView(equipment, warnings));
  }
  if (method === 'PATCH' && id && match[2] === '/status') {
    if (body.version !== equipment.version) return sendProblem(response, 409, 'VERSION_CONFLICT');
    if (!MANUAL[equipment.ownershipStatus]?.includes(body.status)) {
      return sendProblem(response, 409, 'INVALID_STATUS_TRANSITION');
    }
    Object.assign(equipment, { ownershipStatus: body.status, version: equipment.version + 1 });
    return sendJson(response, 200, publicView(equipment));
  }
  if (method === 'DELETE' && id && !match[2]) {
    equipmentById.delete(id);
    return sendJson(response, 204);
  }
  return sendProblem(response, 404, 'NOT_FOUND');
}

const routes = {
  'GET /health': (_body, response) => sendJson(response, 200, { status: 'UP' }),

  'POST /api/v1/auth/register': (body, response) => {
    if (body.email === TAKEN_EMAIL) return sendProblem(response, 409, 'EMAIL_ALREADY_REGISTERED');
    sendJson(response, 201, { id: randomUUID(), email: body.email, displayName: body.displayName });
  },

  'POST /api/v1/auth/login': (body, response) => {
    if (body.password !== PASSWORD) return sendProblem(response, 401, 'INVALID_CREDENTIALS');
    sendJson(response, 200, issueTokens(body.email));
  },

  'POST /api/v1/auth/refresh': (body, response) => {
    refreshCalls += 1;
    const email = refreshOwners.get(body.refreshToken);
    if (!refreshOwners.delete(body.refreshToken)) {
      return sendProblem(response, 401, 'INVALID_REFRESH_TOKEN');
    }
    sendJson(response, 200, issueTokens(email));
  },

  'POST /api/v1/auth/logout': (body, response) => {
    refreshOwners.delete(body.refreshToken);
    sendJson(response, 204);
  },

  'POST /__test/expire-sessions': (_body, response) => {
    refreshOwners.clear();
    sendJson(response, 204);
  },
  'POST /__test/revoke-access': (_body, response) => {
    accessOwners.clear();
    refreshOwners.clear();
    sendJson(response, 204);
  },
  'POST /__test/touch-equipment': (body, response) => {
    const equipment = equipmentById.get(body.id);
    if (!equipment) return sendProblem(response, 404, 'EQUIPMENT_NOT_FOUND');
    equipment.version += 1;
    sendJson(response, 204);
  },
  'POST /__test/reset-equipment': (_body, response) => {
    equipmentById.clear();
    sendJson(response, 204);
  },
  'GET /__test/stats': (_body, response) => sendJson(response, 200, { refreshCalls }),
};

createServer(async (request, response) => {
  const url = new URL(request.url, 'http://x');
  try {
    const body = await readJson(request);
    const handleRoute = routes[`${request.method} ${url.pathname}`];
    if (handleRoute) return handleRoute(body, response);

    if (
      url.pathname.startsWith('/api/v1/equipment') ||
      url.pathname === '/api/v1/brands/suggestions'
    ) {
      const owner = ownerOf(request);
      if (!owner) return sendProblem(response, 401, 'UNAUTHENTICATED');
      if (url.pathname === '/api/v1/brands/suggestions') {
        const q = (url.searchParams.get('q') ?? '').toLowerCase();
        return sendJson(
          response,
          200,
          KNOWN_BRANDS.filter((brand) => brand.toLowerCase().startsWith(q)),
        );
      }
      return handleEquipment(request.method, url, body, owner, response);
    }
    sendProblem(response, 404, 'NOT_FOUND');
  } catch {
    sendProblem(response, 400, 'VALIDATION_ERROR');
  }
}).listen(PORT, () => console.log(`Fake backend on http://localhost:${PORT}`));
