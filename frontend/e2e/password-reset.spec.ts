import { expect, test } from '@playwright/test';

test('It asks for a link from the login page', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('link', { name: '¿Has olvidado tu contraseña?' }).click();
  await expect(page).toHaveURL('/forgot-password');

  await page.getByLabel('Correo electrónico').fill('ana@example.com');
  await page.getByRole('button', { name: 'Enviar enlace' }).click();

  await expect(page.getByRole('status')).toContainText('Si hay una cuenta con ese correo');
});

test('It changes the password without sending the token in any URL', async ({ page }) => {
  const urls: string[] = [];
  page.on('request', (request) => urls.push(`${request.url()} ${request.headers().referer ?? ''}`));

  await page.goto('/reset-password#token=valid-reset-token');
  await expect(page.getByLabel('Contraseña nueva')).toBeVisible();
  await expect(page).toHaveURL('/reset-password');

  await page.getByLabel('Contraseña nueva').fill('brand-new-password');
  await page.getByRole('button', { name: 'Cambiar la contraseña' }).click();

  await expect(page.getByRole('status')).toContainText('Tu contraseña se ha cambiado');
  await page.getByRole('link', { name: 'Entrar' }).click();
  await expect(page).toHaveURL('/login');
  expect(urls.filter((url) => url.split('#')[0]!.includes('valid-reset-token'))).toEqual([]);
});

test('It explains a link that is not valid and offers another one', async ({ page }) => {
  await page.goto('/reset-password#token=used-token');
  await page.getByLabel('Contraseña nueva').fill('brand-new-password');
  await page.getByRole('button', { name: 'Cambiar la contraseña' }).click();

  await expect(page.getByRole('alert').first()).toContainText('El enlace no es válido');
  await page.getByRole('link', { name: 'Pedir otro enlace' }).click();
  await expect(page).toHaveURL('/forgot-password');
});

test('It closes the session of this browser after the change', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Correo electrónico').fill('ana@example.com');
  await page.getByLabel('Contraseña').fill('correct-password');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL('/');

  await page.goto('/reset-password#token=valid-reset-token');
  await page.getByLabel('Contraseña nueva').fill('brand-new-password');
  await page.getByRole('button', { name: 'Cambiar la contraseña' }).click();
  await expect(page.getByRole('status')).toContainText('Tu contraseña se ha cambiado');

  await page.goto('/account');
  await expect(page).toHaveURL('/login?next=%2Faccount');
});
