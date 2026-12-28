import { headers } from 'next/headers';
import { describe, expect, test, vi } from 'vitest';
import { clientIp } from '@/shared/api/client-ip';

vi.mock('next/headers', () => ({ headers: vi.fn() }));

function forwardedFor(value?: string): void {
  const incoming = new Headers(value === undefined ? {} : { 'x-forwarded-for': value });
  vi.mocked(headers).mockResolvedValue(incoming as Awaited<ReturnType<typeof headers>>);
}

describe('clientIp', () => {
  test('It reads the address set by the proxy', async () => {
    forwardedFor('203.0.113.7');

    await expect(clientIp()).resolves.toBe('203.0.113.7');
  });

  test('It ignores addresses invented by the client', async () => {
    forwardedFor('1.1.1.1, 203.0.113.7');

    await expect(clientIp()).resolves.toBe('203.0.113.7');
  });

  test.each([undefined, '', '203.0.113.7, '])('It is undefined for %j', async (value) => {
    forwardedFor(value);

    await expect(clientIp()).resolves.toBeUndefined();
  });
});
