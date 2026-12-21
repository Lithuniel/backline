import { type BrowserContext, expect, type Page, test } from '@playwright/test';

const FAKE_BACKEND = 'http://localhost:8099';

async function logIn(page: Page, email = 'ana@example.com') {
  await page.goto('/login');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña').fill('correct-password');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL('/');
}

async function addEquipment(page: Page, brand: string, model: string, serialNumber = '') {
  await page.getByRole('link', { name: '+ Añadir equipo' }).click();
  await expect(page).toHaveURL('/equipment/new');
  await page.waitForLoadState('networkidle');
  await page.getByLabel('Tipo').selectOption({ label: 'Guitarra eléctrica' });
  await page.getByLabel('Marca').fill(brand);
  await page.getByLabel('Modelo').fill(model);
  if (serialNumber) {
    await page.getByLabel('Número de serie').fill(serialNumber);
  }
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('heading', { level: 1, name: model })).toBeVisible();
}

function currentId(page: Page): string {
  return new URL(page.url()).pathname.split('/')[2]!;
}

async function horizontalScroll(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth);
}

async function findCookie(context: BrowserContext, name: string) {
  return (await context.cookies()).find((browserCookie) => browserCookie.name === name);
}

test.beforeEach(async ({ request }) => {
  await request.post(`${FAKE_BACKEND}/__test/reset-equipment`);
});

test('It creates, lists, searches, filters, edits and deletes an equipment', async ({ page }) => {
  await logIn(page);
  await expect(page.getByRole('link', { name: 'Añadir el primero' })).toBeVisible();

  await addEquipment(page, 'Gibson', 'Les Paul Standard');
  await page.goto('/');
  await addEquipment(page, 'Fender', 'Stratocaster');
  await page.goto('/');
  await expect(page.getByText('2 instrumentos')).toBeVisible();

  await page.getByLabel('Buscar', { exact: true }).fill('strat');
  await page.getByRole('button', { name: 'Aplicar' }).click();
  await expect(page).toHaveURL('/?q=strat&type=&status=');
  const list = page.getByRole('list', { name: 'Instrumentos' });
  await expect(list.getByRole('link')).toHaveCount(1);

  await page.getByLabel('Estado').selectOption({ label: 'Robado' });
  await page.getByRole('button', { name: 'Aplicar' }).click();
  await expect(page.getByText('Sin resultados')).toBeVisible();

  await page.goto('/');
  await list.getByRole('link', { name: /Stratocaster/ }).click();
  await page.getByRole('link', { name: 'Editar' }).click();
  await expect(page.getByRole('heading', { name: 'Editar equipo' })).toBeVisible();
  await page.getByLabel('Modelo').fill('Stratocaster Plus');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('status')).toHaveText('Cambios guardados.');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Stratocaster Plus');

  await page.getByRole('button', { name: 'Borrar' }).click();
  await expect(page.getByRole('dialog')).toContainText('No hay papelera');
  await page.getByRole('button', { name: 'Borrar definitivamente' }).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByText('1 instrumento', { exact: true })).toBeVisible();
});

test('It marks an equipment as stolen and back after confirming', async ({ page }) => {
  await logIn(page);
  await addEquipment(page, 'PRS', 'Modern Eagle V');

  await page.getByRole('button', { name: 'Marcar como «Robado»' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Confirmar' }).click();

  await expect(page.getByRole('button', { name: 'Marcar como «En posesión»' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Vendido|Cambiado|Regalado/ })).toHaveCount(0);
});

test('It never shows the equipment of another user', async ({ page, context }) => {
  await logIn(page, 'ana@example.com');
  await addEquipment(page, 'Nik Huber', 'Dolphin II');
  const anasId = currentId(page);

  await context.clearCookies();
  await logIn(page, 'bob@example.com');
  await expect(page.getByText('0 instrumentos')).toBeVisible();

  await page.goto(`/equipment/${anasId}`);
  await expect(page.getByRole('heading', { name: 'Equipo no encontrado' })).toBeVisible();
  await page.goto(`/equipment/${anasId}/edit`);
  await expect(page.getByRole('heading', { name: 'Equipo no encontrado' })).toBeVisible();
});

test('It treats a malformed id as not found', async ({ page }) => {
  await logIn(page);

  await page.goto('/equipment/..%2Fauth%2Flogout');

  await expect(page.getByRole('heading', { name: 'Equipo no encontrado' })).toBeVisible();
});

test('It validates brand and model before sending', async ({ page }) => {
  await logIn(page);
  await page.goto('/equipment/new');

  await page.getByRole('button', { name: 'Guardar' }).click();

  await expect(page.getByLabel('Marca')).toHaveAccessibleDescription('Este campo es obligatorio.');
  await expect(page.getByLabel('Modelo')).toHaveAccessibleDescription('Este campo es obligatorio.');
});

test('It keeps what was written when someone else changed the equipment', async ({
  page,
  request,
}) => {
  await logIn(page);
  await addEquipment(page, 'Fender', 'Precision Bass');
  const id = currentId(page);
  await page.getByRole('link', { name: 'Editar' }).click();
  await expect(page.getByRole('heading', { name: 'Editar equipo' })).toBeVisible();
  await page.waitForLoadState('networkidle');

  await request.post(`${FAKE_BACKEND}/__test/touch-equipment`, { data: { id } });
  await page.getByLabel('Modelo').fill('Jazz Bass');
  await page.getByRole('button', { name: 'Guardar' }).click();

  await expect(page.locator('form').getByRole('alert')).toContainText(
    'se han actualizado en otra sesión',
  );
  await expect(page.getByLabel('Modelo')).toHaveValue('Jazz Bass');

  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Jazz Bass');
});

test('It warns about a repeated serial number without blocking', async ({ page }) => {
  await logIn(page);
  await addEquipment(page, 'Gibson', 'SG', '012345');
  await page.goto('/');

  await addEquipment(page, 'Gibson', 'SG Junior', '012345');

  await expect(page.getByText('Ya tienes otro equipo de esta marca')).toBeVisible();
});

test('It closes a session the backend no longer accepts', async ({ page, context, request }) => {
  await logIn(page);

  await request.post(`${FAKE_BACKEND}/__test/revoke-access`);
  await page.goto('/');

  await expect(page).toHaveURL(/\/login/);
  expect(await findCookie(context, '__Host-bl_access')).toBeUndefined();
});

test('It fits a 360 px screen on every equipment page', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await logIn(page);
  await addEquipment(page, 'Gibson Custom Shop', 'R9 1959 Les Paul Reissue');
  const id = currentId(page);

  for (const path of ['/', '/equipment/new', `/equipment/${id}`, `/equipment/${id}/edit`]) {
    await page.goto(path);
    expect(await horizontalScroll(page), path).toBeLessThanOrEqual(360);
  }
});
