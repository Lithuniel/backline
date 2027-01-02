import { expect, type Page, test } from '@playwright/test';

const FAKE_BACKEND = 'http://localhost:8099';

async function enterDemo(page: Page) {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Ver la demo' }).click();
  await expect(page).toHaveURL('/');
}

async function openList(page: Page) {
  await page.getByRole('link', { name: 'Equipo', exact: true }).click();
  await expect(page).toHaveURL('/equipment');
}

test.beforeEach(async ({ request }) => {
  await request.post(`${FAKE_BACKEND}/__test/reset-equipment`);
});

test('It enters the demo with one click and browses without any way to change data', async ({
  page,
}) => {
  await enterDemo(page);

  await expect(page.getByRole('region', { name: 'Demo' })).toContainText('solo lectura');
  await expect(page.getByRole('link', { name: /Añadir equipo/ })).toHaveCount(0);

  await openList(page);
  await page.getByRole('link', { name: /Demo Stratocaster/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Demo Stratocaster' })).toBeVisible();
  await page.getByRole('tab', { name: 'Adquisición' }).click();
  await expect(page.getByRole('tabpanel')).toContainText('1.500');
  for (const name of ['Editar', 'Añadir']) {
    await expect(page.getByRole('link', { name, exact: true })).toHaveCount(0);
  }
  await expect(page.getByRole('button', { name: /Borrar|Cambiar estado/ })).toHaveCount(0);
  await expect(page.locator('input[type="file"]')).toHaveCount(0);

  await page.getByRole('tab', { name: /Fotos/ }).click();
  await page.getByRole('button', { name: 'Abrir foto 1' }).click();
  await expect(page.getByRole('dialog').getByText('Vista frontal')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Guardar pie' })).toHaveCount(0);
});

test('It shows what the demo collection cost', async ({ page }) => {
  await enterDemo(page);

  await expect(page.getByRole('heading', { level: 1, name: 'Mi colección' })).toBeVisible();
  await expect(page.getByRole('definition').first()).toHaveText('1.500 €');
  await expect(page.getByRole('link', { name: /Añadir/ })).toHaveCount(0);
});

test('It keeps the demo away from the forms, also by URL', async ({ page }) => {
  await enterDemo(page);
  await openList(page);
  const detail = await page.getByRole('link', { name: /Demo Stratocaster/ }).getAttribute('href');

  await page.goto('/equipment/new');
  await expect(page).toHaveURL('/equipment');

  await page.goto(`${detail}/edit`);
  await expect(page).toHaveURL(detail!);
});

test('It rejects a photo upload sent by hand from the demo', async ({ page }) => {
  await enterDemo(page);
  await openList(page);
  const detail = await page.getByRole('link', { name: /Demo Stratocaster/ }).getAttribute('href');

  const result = await page.evaluate(
    async (path) => {
      const form = new FormData();
      form.set('file', new File([new Uint8Array([1])], 'x.jpg', { type: 'image/jpeg' }));
      const response = await fetch(path, { method: 'POST', body: form });
      return { status: response.status, body: await response.json() };
    },
    detail!.replace('/equipment/', '/photos/'),
  );

  expect(result.status).toBe(403);
  expect(result.body.code).toBe('DEMO_READ_ONLY');
});

test('It leaves the demo and logs in with a normal account that can edit', async ({
  page,
  context,
}) => {
  await enterDemo(page);
  const names = (await context.cookies()).map((cookie) => cookie.name);
  expect(names).toEqual(['__Host-bl_access']);

  await page.getByRole('button', { name: 'Salir de la demo' }).click();
  await expect(page).toHaveURL('/login');

  await page.getByLabel('Correo electrónico').fill('ana@example.com');
  await page.getByLabel('Contraseña').fill('correct-password');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByRole('region', { name: 'Demo' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: /Añadir equipo/ })).toBeVisible();
  await expect(page.getByText('Demo Stratocaster')).toHaveCount(0);
});
