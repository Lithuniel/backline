import { expect, type Page, test } from '@playwright/test';

const FAKE_BACKEND = 'http://localhost:8099';

async function logIn(page: Page) {
  await page.goto('/login');
  await page.getByLabel('Correo electrónico').fill('ana@example.com');
  await page.getByLabel('Contraseña').fill('correct-password');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL('/');
}

type Purchase = { type: string; model: string; date?: string; value?: string; currency?: string };

async function addPurchase(page: Page, { type, model, date, value, currency }: Purchase) {
  await page.goto('/equipment/new');
  await page.waitForLoadState('networkidle');
  await page.getByLabel('Tipo').selectOption({ label: type });
  await page.getByLabel('Marca', { exact: true }).fill('Fender');
  await page.getByLabel('Modelo').fill(model);
  await page.getByText('Adquisición', { exact: true }).click();
  if (date) await page.getByLabel('Fecha', { exact: true }).fill(date);
  if (value) await page.getByLabel('Valor', { exact: true }).fill(value);
  if (currency) await page.getByLabel('Moneda').selectOption(currency);
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('heading', { level: 1, name: model })).toBeVisible();
}

test.beforeEach(async ({ request }) => {
  await request.post(`${FAKE_BACKEND}/__test/reset-equipment`);
});

test('It goes from an empty collection to the charts and changes the currency', async ({
  page,
}) => {
  await logIn(page);
  await expect(page.getByRole('heading', { name: 'Empieza tu colección' })).toBeVisible();

  await addPurchase(page, {
    type: 'Guitarra eléctrica',
    model: 'Stratocaster',
    date: '2020-02-14',
    value: '1.800',
  });
  await page.getByRole('link', { name: 'Inicio' }).click();
  await expect(page.getByRole('heading', { name: 'Aún no hay gráficos' })).toBeVisible();

  await addPurchase(page, {
    type: 'Bajo',
    model: 'Precision',
    date: '2022-06-01',
    value: '1.000',
    currency: 'USD',
  });
  await addPurchase(page, { type: 'Guitarra acústica', model: 'Newporter' });

  await page.getByRole('link', { name: 'Inicio' }).click();
  const total = page.getByRole('definition').first();
  await expect(total).toHaveText('2.600 €');
  await expect(page.getByText('Hay 1 instrumento sin precio')).toBeVisible();
  await expect(page.getByText('Banco Central Europeo')).toBeVisible();
  const byType = page.getByRole('list', { name: 'Pagado por tipo' });
  await expect(byType.getByRole('listitem')).toHaveCount(2);
  await expect(byType.getByRole('listitem').first()).toContainText('1.800 €');
  await expect(page.getByRole('region', { name: 'Pagado por año de compra' }).last()).toContainText(
    '2022',
  );

  await page.getByLabel('Moneda').focus();
  await page.getByLabel('Moneda').selectOption('USD');
  await expect(page).toHaveURL('/?currency=USD');
  await expect(total).toHaveText('3.250 US$');
  await expect(page.getByLabel('Moneda')).toBeFocused();

  await page.goBack();
  await expect(total).toHaveText('2.600 €');
  await expect(page.getByLabel('Moneda')).toHaveValue('EUR');
});

test('It fits a 360 px screen with huge amounts and many years', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await logIn(page);
  for (const year of [2015, 2017, 2019, 2021, 2023, 2025]) {
    await addPurchase(page, {
      type: 'Guitarra eléctrica',
      model: `Model ${year}`,
      date: `${year}-01-10`,
      value: '9.999.999.999,99',
    });
  }

  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Pagado por tipo' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
