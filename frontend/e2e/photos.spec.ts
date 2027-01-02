import { expect, type Page, test } from '@playwright/test';

const FAKE_BACKEND = 'http://localhost:8099';

async function logIn(page: Page, email = 'ana@example.com') {
  await page.goto('/login');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña').fill('correct-password');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL('/');
}

async function addEquipment(page: Page, model: string) {
  await page.goto('/equipment/new');
  await page.waitForLoadState('networkidle');
  await page.getByLabel('Tipo').selectOption({ label: 'Guitarra eléctrica' });
  await page.getByLabel('Marca', { exact: true }).fill('Fender');
  await page.getByLabel('Modelo').fill(model);
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('heading', { level: 1, name: model })).toBeVisible();
  await page.getByRole('tab', { name: /Fotos/ }).click();
}

async function jpeg(page: Page, name: string, color: string) {
  const dataUrl = await page.evaluate((fill) => {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 480;
    const context = canvas.getContext('2d');
    if (context) {
      context.fillStyle = fill;
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    return canvas.toDataURL('image/jpeg', 0.9);
  }, color);
  return {
    name,
    mimeType: 'image/jpeg',
    buffer: Buffer.from(dataUrl.split(',')[1] ?? '', 'base64'),
  };
}

async function uploadThree(page: Page) {
  const files = [
    await jpeg(page, 'red.jpg', '#c0392b'),
    await jpeg(page, 'green.jpg', '#27ae60'),
    await jpeg(page, 'blue.jpg', '#2980b9'),
  ];
  await page.getByLabel('Añadir fotos').setInputFiles(files);
  await expect(page.getByText('3 de 15')).toBeVisible();
}

function gallery(page: Page) {
  return page.getByRole('list').filter({ has: page.getByRole('button', { name: /Abrir foto/ }) });
}

async function shownPhotoIds(page: Page): Promise<string[]> {
  return gallery(page)
    .locator('img')
    .evaluateAll((images) =>
      images.map((image) => new URL(image.getAttribute('src') ?? '', 'http://x').pathname),
    )
    .then((paths) => paths.map((path) => path.split('/')[3] ?? ''));
}

test.beforeEach(async ({ request }) => {
  await request.post(`${FAKE_BACKEND}/__test/reset-equipment`);
});

test('It uploads photos, shows them and uses the first one as cover', async ({ page }) => {
  await logIn(page);
  await addEquipment(page, 'Stratocaster');
  await expect(page.getByText('Este equipo aún no tiene fotos.')).toBeVisible();

  await uploadThree(page);

  await expect(gallery(page).getByRole('button', { name: /Abrir foto/ })).toHaveCount(3);
  await expect(gallery(page).getByText('Portada')).toHaveCount(1);
  const thumbnail = gallery(page).locator('img').first();
  await expect
    .poll(() => thumbnail.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0);
  const [cover] = await shownPhotoIds(page);

  await page.goto('/equipment');
  await expect(page.locator(`img[src*="${cover}"]`)).toBeVisible();
});

test('It edits a caption, makes a cover and deletes a photo from the viewer', async ({ page }) => {
  await logIn(page);
  await addEquipment(page, 'Telecaster');
  await uploadThree(page);
  const [first, second] = await shownPhotoIds(page);

  await page.getByRole('button', { name: 'Abrir foto 3' }).click();
  const viewer = page.getByRole('dialog', { name: 'Foto 3 de 3' });
  await expect(viewer).toBeVisible();
  await viewer.getByLabel('Pie de foto').fill('Golpe en el clavijero');
  await viewer.getByRole('button', { name: 'Guardar pie' }).click();
  await expect(viewer.getByText('Pie guardado.')).toBeVisible();

  await viewer.getByRole('button', { name: 'Hacer portada' }).click();
  await expect(page.getByRole('dialog', { name: 'Foto 1 de 3' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Foto 1: Golpe en el clavijero' })).toBeVisible();

  await page.getByRole('button', { name: 'Borrar foto' }).click();
  await page
    .getByRole('dialog', { name: '¿Borrar esta foto?' })
    .getByRole('button', { name: 'Borrar foto' })
    .click();

  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByText('2 de 15')).toBeVisible();
  expect(await shownPhotoIds(page)).toEqual([first, second]);
});

test('It reorders the photos by dragging one onto another', async ({ page }) => {
  await logIn(page);
  await addEquipment(page, 'Jazzmaster');
  await uploadThree(page);
  const [first, second, third] = await shownPhotoIds(page);

  await gallery(page).scrollIntoViewIfNeeded();
  const from = await page.getByRole('button', { name: 'Abrir foto 3' }).boundingBox();
  const to = await page.getByRole('button', { name: 'Abrir foto 1' }).boundingBox();
  if (!from || !to) {
    throw new Error('The thumbnails are not visible');
  }
  const session = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x: number, y: number) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
    });
  const start = { x: from.x + from.width / 2, y: from.y + from.height / 2 };
  const end = { x: to.x + to.width / 2, y: to.y + to.height / 2 };
  await touch('touchStart', start.x, start.y);
  await page.waitForTimeout(400);
  for (let step = 1; step <= 12; step++) {
    await touch(
      'touchMove',
      start.x + ((end.x - start.x) * step) / 12,
      start.y + ((end.y - start.y) * step) / 12,
    );
  }
  await touch('touchEnd', end.x, end.y);

  await expect.poll(() => shownPhotoIds(page)).toEqual([third, first, second]);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.reload();
  await page.getByRole('tab', { name: /Fotos/ }).click();
  await expect.poll(() => shownPhotoIds(page)).toEqual([third, first, second]);
});

test('It never shows the photos of another user', async ({ page, browser }) => {
  await logIn(page);
  await addEquipment(page, 'Mustang');
  await uploadThree(page);
  const equipmentId = new URL(page.url()).pathname.split('/')[2] ?? '';
  const [photoId] = await shownPhotoIds(page);

  const otherContext = await browser.newContext({ baseURL: test.info().project.use.baseURL });
  const other = await otherContext.newPage();
  await logIn(other, 'luis@example.com');

  const photo = await other.request.get(`/photos/${equipmentId}/${photoId}?size=thumb`);
  expect(photo.status()).toBe(404);
  await other.goto(`/equipment/${equipmentId}`);
  await expect(other.getByRole('heading', { name: 'Equipo no encontrado' })).toBeVisible();
  await otherContext.close();
});
