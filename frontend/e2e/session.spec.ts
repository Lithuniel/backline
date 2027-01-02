import { type BrowserContext, expect, type Page, test } from '@playwright/test';

const FAKE_BACKEND = 'http://localhost:8099';
const ACCESS_COOKIE = '__Host-bl_access';
const REFRESH_COOKIE = '__Host-bl_refresh';

async function logIn(page: Page, next = '') {
  await page.goto(`/login${next}`);
  await page.getByLabel('Correo electrónico').fill('ana@example.com');
  await page.getByLabel('Contraseña').fill('correct-password');
  await page.getByRole('button', { name: 'Entrar' }).click();
}

async function findCookie(context: BrowserContext, name: string) {
  return (await context.cookies()).find((browserCookie) => browserCookie.name === name);
}

async function dropAccessCookie(context: BrowserContext) {
  await context.clearCookies({ name: ACCESS_COOKIE });
}

test('It sends a visitor without session to login and back after logging in', async ({ page }) => {
  await page.goto('/account');
  await expect(page).toHaveURL('/login?next=%2Faccount');

  await page.getByLabel('Correo electrónico').fill('ana@example.com');
  await page.getByLabel('Contraseña').fill('correct-password');
  await page.getByRole('button', { name: 'Entrar' }).click();

  await expect(page).toHaveURL('/account');
  await expect(page.getByRole('heading', { name: 'Cuenta' })).toBeVisible();
});

test('It keeps the tokens out of JavaScript', async ({ page, context }) => {
  await logIn(page);
  await expect(page).toHaveURL('/');

  expect(await page.evaluate(() => document.cookie)).toBe('');

  for (const name of [ACCESS_COOKIE, REFRESH_COOKIE]) {
    const sessionCookie = await findCookie(context, name);
    expect(sessionCookie, name).toBeDefined();
    expect(sessionCookie?.httpOnly).toBe(true);
    expect(sessionCookie?.secure).toBe(true);
    expect(sessionCookie?.sameSite).toBe('Lax');
    expect(sessionCookie?.path).toBe('/');
  }
});

test('It shows INVALID_CREDENTIALS in Spanish', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Correo electrónico').fill('ana@example.com');
  await page.getByLabel('Contraseña').fill('wrong-password');
  await page.getByRole('button', { name: 'Entrar' }).click();

  await expect(page.locator('form').getByRole('alert')).toHaveText(
    'El correo o la contraseña no son correctos.',
  );
  await expect(page.getByLabel('Correo electrónico')).toHaveValue('ana@example.com');
});

async function registrationTokenFor(request: Page['request'], email: string) {
  const response = await request.post(`${FAKE_BACKEND}/__test/registration-token`, {
    data: { email },
  });
  return ((await response.json()) as { token: string }).token;
}

test('It registers a new account by email and confirms it from the link', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Correo electrónico').fill('new@example.com');
  await page.getByRole('button', { name: 'Crear cuenta' }).click();

  await expect(page.getByRole('status')).toHaveText(
    'Te hemos enviado un correo para terminar de crear tu cuenta.',
  );

  const token = await registrationTokenFor(page.request, 'new@example.com');
  await page.goto(`/confirm-account#token=${token}`);
  await page.getByLabel('Nombre').fill('Ana');
  await page.getByLabel('Contraseña').fill('correct-password');
  await page.getByRole('button', { name: 'Crear cuenta' }).click();

  await expect(page).toHaveURL('/');
  await expect(page.getByRole('heading', { name: 'Mi colección' })).toBeVisible();
});

test('It answers the same for an email that already has an account', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Correo electrónico').fill('taken@example.com');
  await page.getByRole('button', { name: 'Crear cuenta' }).click();

  await expect(page.getByRole('status')).toHaveText(
    'Te hemos enviado un correo para terminar de crear tu cuenta.',
  );
});

test('It rejects an unknown or expired confirmation link', async ({ page }) => {
  await page.goto('/confirm-account#token=not-a-real-token');
  await page.getByLabel('Nombre').fill('Ana');
  await page.getByLabel('Contraseña').fill('correct-password');
  await page.getByRole('button', { name: 'Crear cuenta' }).click();

  await expect(page.getByRole('alert').first()).toContainText('El enlace no es válido');
});

test('It logs out after confirming and closes the session', async ({ page, context }) => {
  await logIn(page, '?next=%2Faccount');
  await expect(page).toHaveURL('/account');

  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cerrar sesión' }).click();

  await expect(page).toHaveURL('/login');
  expect(await findCookie(context, ACCESS_COOKIE)).toBeUndefined();
  expect(await findCookie(context, REFRESH_COOKIE)).toBeUndefined();

  await page.goto('/account');
  await expect(page).toHaveURL('/login?next=%2Faccount');
});

test('It renews the session when the access cookie has expired', async ({ page, context }) => {
  await logIn(page);
  await expect(page).toHaveURL('/');
  const oldRefresh = (await findCookie(context, REFRESH_COOKIE))?.value;

  await dropAccessCookie(context);
  await page.goto('/account');

  await expect(page).toHaveURL('/account');
  expect(await findCookie(context, ACCESS_COOKIE)).toBeDefined();
  expect((await findCookie(context, REFRESH_COOKIE))?.value).not.toBe(oldRefresh);
});

test('It renews only once for parallel requests', async ({ page, context, request }) => {
  await logIn(page);
  await expect(page).toHaveURL('/');
  await dropAccessCookie(context);
  const refreshCallsBefore = (await (await request.get(`${FAKE_BACKEND}/__test/stats`)).json())
    .refreshCalls;

  const cookieHeader = (await context.cookies())
    .map((browserCookie) => `${browserCookie.name}=${browserCookie.value}`)
    .join('; ');
  const responses = await Promise.all(
    ['/', '/account', '/'].map((path) =>
      request.get(path, { headers: { cookie: cookieHeader }, maxRedirects: 0 }),
    ),
  );

  expect(responses.map((response) => response.status())).toEqual([200, 200, 200]);
  const refreshCallsAfter = (await (await request.get(`${FAKE_BACKEND}/__test/stats`)).json())
    .refreshCalls;
  expect(refreshCallsAfter - refreshCallsBefore).toBe(1);
});

test('It sends an expired session to login', async ({ page, context, request }) => {
  await logIn(page);
  await expect(page).toHaveURL('/');

  await dropAccessCookie(context);
  await request.post(`${FAKE_BACKEND}/__test/expire-sessions`);
  await page.goto('/account');

  await expect(page).toHaveURL('/login?next=%2Faccount');
  expect(await findCookie(context, REFRESH_COOKIE)).toBeUndefined();
});

test('It rejects an action sent from another origin', async ({ request }) => {
  const response = await request.post('/login', {
    headers: { Origin: 'https://evil.example', 'Next-Action': 'any' },
    data: '[]',
    maxRedirects: 0,
  });

  expect(response.status()).toBe(403);
});

test('It fits a 360 px screen without horizontal scroll', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });

  for (const path of [
    '/login',
    '/register',
    '/confirm-account',
    '/forgot-password',
    '/reset-password',
  ]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      360,
    );
  }

  await logIn(page, '?next=%2Faccount');
  await expect(page).toHaveURL('/account');
  for (const path of ['/', '/account']) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      360,
    );
  }
});
