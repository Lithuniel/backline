import { expect, test } from '@playwright/test';

test('It shows the icons of the site without a session', async ({ page, request }) => {
  await page.goto('/login');

  for (const [rel, type] of [
    ['icon', 'image/svg+xml'],
    ['apple-touch-icon', 'image/png'],
  ] as const) {
    const href = await page.locator(`link[rel="${rel}"]`).getAttribute('href');
    const response = await request.get(href!, { maxRedirects: 0 });

    expect(response.status(), rel).toBe(200);
    expect(response.headers()['content-type'], rel).toBe(type);
  }
});
