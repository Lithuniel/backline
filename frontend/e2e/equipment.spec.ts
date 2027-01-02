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
  await page.getByLabel('Marca', { exact: true }).fill(brand);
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
  await page.goto('/equipment');
  await addEquipment(page, 'Fender', 'Stratocaster');
  await page.goto('/equipment');
  await expect(page.getByText('2 instrumentos')).toBeVisible();

  await page.getByLabel('Buscar', { exact: true }).fill('strat');
  await page.getByRole('button', { name: 'Aplicar' }).click();
  await expect(page).toHaveURL('/equipment?q=strat&type=&status=');
  const list = page.getByRole('list', { name: 'Instrumentos' });
  await expect(list.getByRole('link')).toHaveCount(1);

  await page.getByLabel('Estado').selectOption({ label: 'Robado' });
  await page.getByRole('button', { name: 'Aplicar' }).click();
  await expect(page.getByText('Sin resultados')).toBeVisible();

  await page.goto('/equipment');
  await list.getByRole('link', { name: /Stratocaster/ }).click();
  await page.getByRole('link', { name: 'Editar' }).click();
  await expect(page.getByRole('heading', { name: 'Editar equipo' })).toBeVisible();
  await page.getByLabel('Modelo').fill('Stratocaster Plus');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('status')).toHaveText('Cambios guardados.');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Stratocaster Plus');

  await page.getByRole('button', { name: 'Borrar equipo' }).click();
  await expect(page.getByRole('dialog')).toContainText('No hay papelera');
  await page.getByRole('button', { name: 'Borrar definitivamente' }).click();
  await expect(page).toHaveURL('/equipment');
  await expect(page.getByText('1 instrumento', { exact: true })).toBeVisible();
});

test('It marks an equipment as stolen and back after confirming', async ({ page }) => {
  await logIn(page);
  await addEquipment(page, 'PRS', 'Modern Eagle V');

  await page.getByRole('button', { name: 'Cambiar estado' }).click();
  await page.getByRole('radio', { name: 'Robado' }).check();
  await page.getByRole('button', { name: 'Guardar estado' }).click();
  await expect(page.getByRole('status')).toHaveText('Cambios guardados.');
  await expect(page.getByRole('article')).toContainText('Robado');

  await page.getByRole('button', { name: 'Cambiar estado' }).click();
  await expect(page.getByRole('radio')).toHaveCount(1);
  await page.getByRole('button', { name: 'Guardar estado' }).click();
  await expect(page.getByRole('article')).toContainText('En posesión');
});

test('It never shows the equipment of another user', async ({ page, context }) => {
  await logIn(page, 'ana@example.com');
  await addEquipment(page, 'Nik Huber', 'Dolphin II');
  const anasId = currentId(page);

  await context.clearCookies();
  await logIn(page, 'bob@example.com');
  await expect(page.getByRole('heading', { name: 'Empieza tu colección' })).toBeVisible();
  await page.goto('/equipment');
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

  await expect(page.getByLabel('Marca', { exact: true })).toHaveAccessibleDescription(
    'Este campo es obligatorio.',
  );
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
    'si guardas de nuevo, sustituirás esos cambios',
  );
  await expect(page.getByLabel('Modelo')).toHaveValue('Jazz Bass');

  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Jazz Bass');
});

test('It says so when the status could not be changed', async ({ page }) => {
  await logIn(page);
  await addEquipment(page, 'Fender', 'Telecaster');

  await page.goto(`/equipment/${currentId(page)}?error=NETWORK_ERROR`);

  await expect(page.getByText('Algo ha ido mal. Inténtalo de nuevo.')).toBeVisible();
});

test('It warns about a repeated serial number without blocking', async ({ page }) => {
  await logIn(page);
  await addEquipment(page, 'Gibson', 'SG', '012345');
  await page.goto('/equipment');

  await addEquipment(page, 'Gibson', 'SG Junior', '012345');

  await expect(page.getByText('Ya tienes otro equipo de esta marca')).toBeVisible();
});

test('It closes a session the backend no longer accepts', async ({ page, context, request }) => {
  await logIn(page);

  await request.post(`${FAKE_BACKEND}/__test/revoke-access`);
  await page.goto('/equipment');

  await expect(page).toHaveURL(/\/login/);
  expect(await findCookie(context, '__Host-bl_access')).toBeUndefined();
});

test('It saves, shows, edits and clears the full record', async ({ page }) => {
  await logIn(page);
  await addEquipment(page, 'Gibson', 'Les Paul Custom');

  await page.getByRole('link', { name: 'Editar' }).click();
  await expect(page.getByRole('heading', { name: 'Editar equipo' })).toBeVisible();
  await page.waitForLoadState('networkidle');
  await page.getByText('Más detalles').click();
  await page.getByLabel('Acabado', { exact: true }).selectOption({ label: 'Nitrocelulosa' });
  await page.getByLabel('Peso (kg)').fill('4,35');
  await page.getByLabel('Incluye estuche').check();
  await page.getByLabel('Notas del estuche').fill('Negro, original');
  await page.getByText('Adquisición', { exact: true }).click();
  await page.getByLabel('Procedencia').selectOption({ label: 'Compra' });
  await page.getByLabel('Fecha', { exact: true }).fill('2021-03-12');
  await page.getByLabel('Valor', { exact: true }).fill('mil');
  await page.getByRole('button', { name: 'Guardar' }).click();

  await expect(page.getByLabel('Valor', { exact: true })).toHaveAccessibleDescription(
    /Escribe un importe/,
  );
  await expect(page.getByLabel('Notas del estuche')).toHaveValue('Negro, original');
  await page.getByLabel('Valor', { exact: true }).fill('1.800');
  await page.getByRole('button', { name: 'Guardar' }).click();

  const details = page.getByRole('tabpanel', { name: 'Detalles' });
  await page.getByRole('tab', { name: 'Detalles' }).click();
  await expect(details).toContainText('Nitrocelulosa');
  await expect(details).toContainText('4,35');
  await expect(details).toContainText('Negro, original');
  const acquisition = page.getByRole('tabpanel', { name: 'Adquisición' });
  await page.getByRole('tab', { name: 'Adquisición' }).click();
  await expect(acquisition).toContainText('12 mar 2021');
  await expect(acquisition).toContainText('1.800');

  await page.getByRole('link', { name: 'Editar' }).click();
  await expect(page.getByLabel('Valor', { exact: true })).toHaveValue('1800');
  await page.waitForLoadState('networkidle');
  await page.getByLabel('Valor', { exact: true }).fill('');
  await page.getByLabel('Incluye estuche').uncheck();
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('status')).toHaveText('Cambios guardados.');
  await page.getByRole('tab', { name: 'Detalles' }).click();
  await expect(details).toContainText('Estuche incluidoNo');
  await expect(details).not.toContainText('Negro, original');
  await page.getByRole('tab', { name: 'Adquisición' }).click();
  await expect(acquisition).not.toContainText('1.800');
});

test('It fits a 360 px screen on every equipment page', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await logIn(page);
  await addEquipment(page, 'Gibson Custom Shop', 'R9 1959 Les Paul Reissue');
  const id = currentId(page);

  await page.goto(`/equipment/${id}/edit`);
  await page.waitForLoadState('networkidle');
  await page.getByText('Más detalles').click();
  await page.getByLabel('Peso (kg)').fill('4,35');
  await page.getByLabel('Modificaciones').fill('Pastillas'.repeat(20));
  await page.getByText('Adquisición', { exact: true }).click();
  await page.getByLabel('Valor', { exact: true }).fill('9.999.999.999,99');
  await page.getByLabel('Número de factura').fill('F'.repeat(60));
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('status')).toHaveText('Cambios guardados.');

  for (const path of [
    '/',
    '/equipment',
    '/equipment/new',
    `/equipment/${id}`,
    `/equipment/${id}/edit`,
  ]) {
    await page.goto(path);
    expect(await horizontalScroll(page), path).toBeLessThanOrEqual(360);
  }
});

test('It keeps the tabs box at the same size on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 860 });
  await logIn(page);
  await addEquipment(page, 'Gibson', 'Les Paul Standard');

  const sizes: unknown[] = [];
  for (const name of ['General', 'Detalles', 'Adquisición', 'Fotos']) {
    await page.getByRole('tab', { name }).click();
    await expect(page.getByRole('tabpanel')).toHaveCount(1);
    sizes.push(await page.getByRole('tabpanel', { name }).boundingBox());
  }

  expect(sizes[0]).toBeTruthy();
  expect(sizes).toEqual(Array(4).fill(sizes[0]));
});
