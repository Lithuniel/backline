import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';

const PORT = Number(process.env.FAKE_BACKEND_PORT ?? 8099);
const PASSWORD = 'correct-password';
const TAKEN_EMAIL = 'taken@example.com';
const KNOWN_BRANDS = ['Fender', 'Gibson', 'Gretsch', 'Ibanez', 'PRS'];

const DEMO_OWNER = 'demo';
const DEMO_PHOTO = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

const RESET_TOKEN = 'valid-reset-token';

const refreshOwners = new Map();
const accessOwners = new Map();
const equipmentById = new Map();
const photosByEquipment = new Map();
const registrationTokens = new Map();
const registeredEmails = new Set([TAKEN_EMAIL]);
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

function issueDemoToken() {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const claims = { sub: DEMO_OWNER, jti: randomUUID(), read_only: true };
  const accessToken = `${encode({ alg: 'HS256' })}.${encode(claims)}.signature`;
  accessOwners.set(accessToken, DEMO_OWNER);
  return { tokenType: 'Bearer', accessToken, expiresIn: 7200 };
}

function seedDemo() {
  const now = new Date().toISOString();
  const id = randomUUID();
  equipmentById.set(id, {
    id,
    owner: DEMO_OWNER,
    equipmentType: 'ELECTRIC_GUITAR',
    brand: 'Fender',
    model: 'Demo Stratocaster',
    serialNumber: null,
    manufactureYear: 2019,
    countryOfManufacture: 'Estados Unidos',
    color: 'Sunburst',
    modifications: null,
    distinguishingMarks: null,
    weightKg: null,
    acquisitionType: 'PURCHASE',
    acquisitionDate: '2020-02-14',
    acquisitionValue: 1500,
    acquisitionCurrency: 'EUR',
    acquisitionCondition: 'NEW',
    invoiceNumber: 'DEMO-F-0001',
    physicalCondition: 'GOOD',
    usualLocation: 'Casa',
    hasCase: true,
    caseNotes: null,
    notes: null,
    stringDetails: {
      numberOfStrings: 6,
      handedness: 'RIGHT',
      finishType: 'POLYESTER',
      finishNotes: null,
    },
    ownershipStatus: 'OWNED',
    version: 0,
    createdAt: now,
    updatedAt: now,
  });
  photosByEquipment.set(id, [
    {
      id: randomUUID(),
      originalFilename: 'demo.png',
      contentType: 'image/png',
      sizeBytes: DEMO_PHOTO.length,
      caption: 'Vista frontal',
      createdAt: now,
      bytes: DEMO_PHOTO,
    },
  ]);
}

async function readRaw(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  return Buffer.concat(chunks);
}

function isMultipart(request) {
  return (request.headers['content-type'] ?? '').startsWith('multipart/form-data');
}

function fileFrom(request, raw) {
  const match = /boundary=(?:"([^"]+)"|([^;]+))/.exec(request.headers['content-type'] ?? '');
  const marker = `--${match?.[1] ?? match?.[2]}`;
  const start = raw.indexOf(marker);
  const headersEnd = raw.indexOf('\r\n\r\n', start);
  const end = raw.indexOf(`\r\n${marker}`, headersEnd);
  if (start === -1 || headersEnd === -1 || end === -1) return undefined;
  const headers = raw.subarray(start, headersEnd).toString('utf8');
  return {
    bytes: raw.subarray(headersEnd + 4, end),
    filename: /filename="([^"]*)"/.exec(headers)?.[1] ?? 'photo.jpg',
    contentType: /content-type: *([^\r\n]+)/i.exec(headers)?.[1] ?? 'application/octet-stream',
  };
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
    coverPhotoId: photosByEquipment.get(id)?.[0]?.id ?? null,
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

function photoView(photo, index) {
  const { id, originalFilename, contentType, sizeBytes, caption, createdAt } = photo;
  return { id, originalFilename, contentType, sizeBytes, caption, sortOrder: index, createdAt };
}

function handlePhotos(request, url, body, raw, owner, response) {
  const match = url.pathname.match(
    /^\/api\/v1\/equipment\/([^/]+)\/photos(?:\/([^/]+))?(\/file)?$/,
  );
  const equipmentId = match?.[1];
  const equipment = equipmentById.get(equipmentId);
  if (!match || equipment?.owner !== owner) {
    return sendProblem(response, 404, 'EQUIPMENT_NOT_FOUND');
  }
  const photos = photosByEquipment.get(equipmentId) ?? [];
  photosByEquipment.set(equipmentId, photos);
  const listView = () => photos.map(photoView);
  const method = request.method;
  const target = match[2];

  if (method === 'GET' && !target) return sendJson(response, 200, listView());
  if (method === 'POST' && !target) {
    if (photos.length >= 15) return sendProblem(response, 409, 'PHOTO_LIMIT_REACHED');
    const file = fileFrom(request, raw);
    if (!file || !['image/jpeg', 'image/png'].includes(file.contentType)) {
      return sendProblem(response, 415, 'UNSUPPORTED_IMAGE');
    }
    const photo = {
      id: randomUUID(),
      originalFilename: file.filename,
      contentType: file.contentType,
      sizeBytes: file.bytes.length,
      caption: null,
      createdAt: new Date().toISOString(),
      bytes: Buffer.from(file.bytes),
    };
    photos.push(photo);
    return sendJson(response, 201, photoView(photo, photos.length - 1));
  }
  if (method === 'PUT' && target === 'order') {
    const ids = body.photoIds ?? [];
    const same = ids.length === photos.length && photos.every((photo) => ids.includes(photo.id));
    if (!same) return sendProblem(response, 400, 'INVALID_PHOTO_ORDER');
    photos.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
    return sendJson(response, 200, listView());
  }
  const index = photos.findIndex((photo) => photo.id === target);
  const photo = photos[index];
  if (!photo) return sendProblem(response, 404, 'PHOTO_NOT_FOUND');
  if (method === 'GET' && match[3]) {
    response.writeHead(200, {
      'Content-Type': photo.contentType,
      'Content-Length': String(photo.bytes.length),
    });
    return response.end(photo.bytes);
  }
  if (method === 'PATCH' && !match[3]) {
    photo.caption = body.caption ?? null;
    return sendJson(response, 200, photoView(photo, index));
  }
  if (method === 'DELETE' && !match[3]) {
    photos.splice(index, 1);
    return sendJson(response, 204);
  }
  return sendProblem(response, 404, 'NOT_FOUND');
}

function handleEquipment(method, url, body, owner, response) {
  const match = url.pathname.match(/^\/api\/v1\/equipment(?:\/([^/]+))?(\/status)?$/);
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

  if (method === 'POST' && !id) {
    const errors = validationErrors(body);
    if (errors.length) return sendProblem(response, 400, 'VALIDATION_ERROR', errors);
    const now = new Date().toISOString();
    const created = {
      ...body,
      acquisitionCurrency: body.acquisitionCurrency ?? 'EUR',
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
    photosByEquipment.delete(id);
    return sendJson(response, 204);
  }
  return sendProblem(response, 404, 'NOT_FOUND');
}

const UNITS_PER_EUR = { EUR: 1, USD: 1.25 };

function paidGroups(items, keyOf) {
  return Object.entries(Object.groupBy(items, keyOf)).map(([key, group]) => ({
    key,
    count: group.length,
    paid: totalOf(group),
  }));
}

function totalOf(items) {
  return items.reduce((sum, item) => sum + item.paid, 0).toFixed(2);
}

function dashboardOf(owner, currency) {
  const owned = [...equipmentById.values()].filter(
    (item) => item.owner === owner && item.ownershipStatus === 'OWNED',
  );
  const priced = owned
    .filter((item) => item.acquisitionValue != null)
    .map((item) => ({
      type: item.equipmentType,
      year: item.acquisitionDate?.slice(0, 4),
      currency: item.acquisitionCurrency,
      paid:
        (item.acquisitionValue * UNITS_PER_EUR[currency]) / UNITS_PER_EUR[item.acquisitionCurrency],
    }));
  const undated = priced.filter((item) => !item.year);
  const converted = priced.some((item) => item.currency !== currency);
  return {
    currency,
    totalPaid: totalOf(priced),
    instrumentCount: owned.length,
    withoutPriceCount: owned.length - priced.length,
    notConvertedCount: 0,
    approximateRateCount: undated.filter((item) => item.currency !== currency).length,
    converted,
    latestRateDate: converted ? '2026-12-31' : null,
    byType: paidGroups(priced, (item) => item.type)
      .sort((a, b) => b.paid - a.paid)
      .map(({ key, ...group }) => ({ equipmentType: key, ...group })),
    byYear: paidGroups(
      priced.filter((item) => item.year),
      (item) => item.year,
    ).map(({ key, ...group }) => ({ year: Number(key), ...group })),
    withoutDate: undated.length ? { count: undated.length, paid: totalOf(undated) } : null,
  };
}

const routes = {
  'GET /health': (_body, response) => sendJson(response, 200, { status: 'UP' }),

  'POST /api/v1/auth/register': (body, response) => {
    if (!registeredEmails.has(body.email)) {
      const token = `register-${randomUUID()}`;
      registrationTokens.set(token, body.email);
    }
    response.writeHead(202);
    response.end();
  },

  'POST /api/v1/auth/register/confirm': (body, response) => {
    const email = registrationTokens.get(body.token);
    if (!email) return sendProblem(response, 400, 'INVALID_TOKEN');
    registrationTokens.delete(body.token);
    registeredEmails.add(email);
    sendJson(response, 201, issueTokens(email));
  },

  'POST /api/v1/auth/login': (body, response) => {
    if (body.password !== PASSWORD) return sendProblem(response, 401, 'INVALID_CREDENTIALS');
    sendJson(response, 200, issueTokens(body.email));
  },

  'POST /api/v1/auth/password/forgot': (_body, response) => {
    response.writeHead(202);
    response.end();
  },

  'POST /api/v1/auth/password/reset': (body, response) => {
    if (body.token !== RESET_TOKEN) return sendProblem(response, 400, 'INVALID_TOKEN');
    refreshOwners.clear();
    sendJson(response, 204);
  },

  'POST /api/v1/auth/demo': (_body, response) => {
    if (![...equipmentById.values()].some((item) => item.owner === DEMO_OWNER)) seedDemo();
    sendJson(response, 200, issueDemoToken());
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
    photosByEquipment.clear();
    sendJson(response, 204);
  },
  'POST /__test/registration-token': (body, response) => {
    const token = [...registrationTokens.entries()].find(([, email]) => email === body.email)?.[0];
    if (!token) return sendProblem(response, 404, 'NOT_FOUND');
    sendJson(response, 200, { token });
  },
  'GET /__test/stats': (_body, response) => sendJson(response, 200, { refreshCalls }),
};

createServer(async (request, response) => {
  const url = new URL(request.url, 'http://x');
  try {
    const raw = await readRaw(request);
    const body = !isMultipart(request) && raw.length ? JSON.parse(raw.toString('utf8')) : {};
    const handleRoute = routes[`${request.method} ${url.pathname}`];
    if (handleRoute) return handleRoute(body, response);

    if (request.method === 'GET' && url.pathname === '/api/v1/dashboard') {
      const owner = ownerOf(request);
      if (!owner) return sendProblem(response, 401, 'UNAUTHENTICATED');
      return sendJson(response, 200, dashboardOf(owner, url.searchParams.get('currency') ?? 'EUR'));
    }

    if (
      url.pathname.startsWith('/api/v1/equipment') ||
      url.pathname === '/api/v1/brands/suggestions'
    ) {
      const owner = ownerOf(request);
      if (!owner) return sendProblem(response, 401, 'UNAUTHENTICATED');
      if (owner === DEMO_OWNER && request.method !== 'GET') {
        return sendProblem(response, 403, 'DEMO_READ_ONLY');
      }
      if (url.pathname === '/api/v1/brands/suggestions') {
        const q = (url.searchParams.get('q') ?? '').toLowerCase();
        return sendJson(
          response,
          200,
          KNOWN_BRANDS.filter((brand) => brand.toLowerCase().startsWith(q)),
        );
      }
      if (/^\/api\/v1\/equipment\/[^/]+\/photos(\/|$)/.test(url.pathname)) {
        return handlePhotos(request, url, body, raw, owner, response);
      }
      return handleEquipment(request.method, url, body, owner, response);
    }
    sendProblem(response, 404, 'NOT_FOUND');
  } catch {
    sendProblem(response, 400, 'VALIDATION_ERROR');
  }
}).listen(PORT, () => console.log(`Fake backend on http://localhost:${PORT}`));
