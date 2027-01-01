import { expect, test } from '@playwright/test';

test('It sends the security headers on every page', async ({ request }) => {
  for (const path of ['/login', '/register', '/confirm-account']) {
    const response = await request.get(path);
    const headers = response.headers();

    expect(headers['x-frame-options'], path).toBe('DENY');
    expect(headers['content-security-policy'], path).toContain("frame-ancestors 'none'");
    expect(headers['content-security-policy'], path).toContain("form-action 'self'");
    expect(headers['strict-transport-security'], path).toBe('max-age=31536000');
    expect(headers['x-content-type-options'], path).toBe('nosniff');
    expect(headers['referrer-policy'], path).toBe('strict-origin-when-cross-origin');
    expect(headers['permissions-policy'], path).toContain('camera=()');
    expect(headers['x-powered-by'], path).toBeUndefined();
  }
});

test('It uses a new nonce for every page', async ({ request }) => {
  const nonces = new Set<string>();
  for (let i = 0; i < 2; i++) {
    const response = await request.get('/login');
    const nonce = /'nonce-([^']+)'/.exec(response.headers()['content-security-policy']!)![1]!;
    expect(await response.text()).toContain(`nonce="${nonce}"`);
    nonces.add(nonce);
  }

  expect(nonces.size).toBe(2);
});

test('It protects the addresses that end like a file', async ({ request }) => {
  for (const path of ['/missing.png', '/equipment/missing.svg', '/icon.svg']) {
    const response = await request.get(path, { maxRedirects: 0 });
    const policy = response.headers()['content-security-policy'];

    expect(policy, path).toContain("default-src 'self'");
    expect(policy, path).not.toContain('script-src');
  }
});

test('It blocks a script injected in the page', async ({ page }) => {
  await page.goto('/login');
  const blocked = page.waitForEvent('console', (message) =>
    message.text().includes('Content Security Policy'),
  );

  await page.evaluate(() => {
    const element = document.createElement('div');
    element.innerHTML = '<img src="/missing" onerror="document.title = \'hacked\'">';
    document.body.append(element);
  });
  await blocked;

  await expect(page).not.toHaveTitle('hacked');
});

test('It blocks nothing of its own pages', async ({ page }) => {
  const violations: string[] = [];
  page.on('console', (message) => {
    if (message.text().includes('Content Security Policy')) {
      violations.push(message.text());
    }
  });

  for (const path of [
    '/login',
    '/register',
    '/confirm-account',
    '/privacy',
    '/forgot-password',
    '/reset-password',
  ]) {
    await page.goto(path, { waitUntil: 'networkidle' });
  }

  expect(violations).toEqual([]);
});
