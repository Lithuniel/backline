import { expect, type Page, test } from '@playwright/test';

const FAKE_BACKEND = 'http://localhost:8099';
const LIGHT_PAGE = 'rgb(243, 237, 232)';
const DARK_PAGE = 'rgb(25, 23, 21)';

const toDark = (page: Page) => page.getByRole('button', { name: 'Cambiar a modo oscuro' });
const toLight = (page: Page) => page.getByRole('button', { name: 'Cambiar a modo claro' });

async function expectThemeColor(page: Page, color: string) {
  const meta = page.locator('meta[name="theme-color"]');
  await expect(meta).toHaveCount(1);
  await expect(meta).toHaveAttribute('content', color);
}

async function enterDemo(page: Page) {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Ver la demo' }).click();
  await expect(page).toHaveURL('/');
}

async function login(page: Page) {
  await page.goto('/login');
  await page.getByLabel('Correo electrónico').fill('ana@example.com');
  await page.getByLabel('Contraseña').fill('correct-password');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL('/');
}

test.beforeEach(async ({ request }) => {
  await request.post(`${FAKE_BACKEND}/__test/reset-equipment`);
});

test('It follows the system until a theme is chosen', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/login');
  await expect(page.locator('body')).toHaveCSS('background-color', DARK_PAGE);

  await enterDemo(page);
  await toLight(page).click();
  await expect(page.locator('body')).toHaveCSS('background-color', LIGHT_PAGE);
  await expect(toDark(page)).toBeVisible();
});

test('It sends the chosen theme in the first HTML and keeps it after leaving the demo', async ({
  page,
  context,
}) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await enterDemo(page);
  await toDark(page).click();
  await expectThemeColor(page, '#191715');

  const cookie = (await context.cookies()).find(({ name }) => name === 'bl_theme');
  expect(cookie).toMatchObject({ value: 'dark', httpOnly: true, secure: true, sameSite: 'Lax' });

  const response = await page.reload();
  expect(await response!.text()).toMatch(/<html[^>]*data-theme="dark"/);
  await expect(page.locator('body')).toHaveCSS('background-color', DARK_PAGE);

  await page.getByRole('button', { name: 'Salir de la demo' }).click();
  await expect(page).toHaveURL('/login');
  await expect(page.locator('body')).toHaveCSS('background-color', DARK_PAGE);
});

test('It shows no switch on the login and register pages', async ({ page }) => {
  for (const path of ['/login', '/register', '/confirm-account']) {
    await page.goto(path);
    await expect(page.getByRole('main')).toBeVisible();
    await expect(toDark(page).or(toLight(page))).toHaveCount(0);
  }
});

test('It ignores a tampered theme cookie', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'bl_theme', value: 'blue', url: baseURL! }]);
  const response = await page.goto('/login');
  expect(await response!.text()).not.toContain('data-theme=');
});

test('It keeps what is typed in a form when the theme changes', async ({ page }) => {
  await login(page);
  await page.goto('/equipment/new');
  await page.getByLabel('Modelo').fill('Jazzmaster');

  const saved = page.waitForResponse((response) => response.request().method() === 'POST');
  await toDark(page).click();
  await saved;

  await expectThemeColor(page, '#191715');
  await expect(page.getByLabel('Modelo')).toHaveValue('Jazzmaster');
});

test('It does not animate the switch with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await enterDemo(page);
  await expect(toDark(page).locator('svg > g')).toHaveCSS('transition-property', 'none');
});
