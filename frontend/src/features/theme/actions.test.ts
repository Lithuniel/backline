// @vitest-environment node
import { cookies } from 'next/headers';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import { saveThemeAction } from './actions';

vi.mock('next/headers', () => ({ cookies: vi.fn() }));

const set = vi.fn();

beforeEach(() => {
  set.mockReset();
  vi.mocked(cookies).mockResolvedValue({ set } as never);
});

describe('saveThemeAction', () => {
  test('It saves a known theme', async () => {
    await saveThemeAction('dark');
    expect(set).toHaveBeenCalledWith('bl_theme', 'dark', expect.any(Object));
  });

  test('It writes nothing for an unknown theme', async () => {
    await saveThemeAction('blue');
    await saveThemeAction({ theme: 'dark' });
    expect(set).not.toHaveBeenCalled();
  });
});
