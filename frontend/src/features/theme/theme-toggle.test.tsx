import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { saveThemeAction } from './actions';
import { ThemeToggle } from './theme-toggle';

vi.mock('./actions', () => ({ saveThemeAction: vi.fn() }));

const root = document.documentElement;

function systemPrefersDark(matches: boolean) {
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches }));
}

beforeEach(() => {
  vi.mocked(saveThemeAction).mockReset().mockResolvedValue(undefined);
  systemPrefersDark(false);
});

afterEach(() => {
  delete root.dataset.theme;
});

describe('ThemeToggle', () => {
  test('It switches from the system theme to the opposite one', async () => {
    systemPrefersDark(true);
    render(<ThemeToggle />);

    await userEvent.click(screen.getByRole('button'));

    expect(root.dataset.theme).toBe('light');
    expect(saveThemeAction).toHaveBeenCalledWith('light');
  });

  test('It gives the chosen theme priority over the system', async () => {
    root.dataset.theme = 'dark';
    render(<ThemeToggle />);

    await userEvent.click(screen.getByRole('button'));
    expect(root.dataset.theme).toBe('light');

    await userEvent.click(screen.getByRole('button'));
    expect(root.dataset.theme).toBe('dark');
    expect(saveThemeAction).toHaveBeenLastCalledWith('dark');
  });

  test('It keeps the change on screen when saving fails', async () => {
    vi.mocked(saveThemeAction).mockRejectedValue(new Error('offline'));
    render(<ThemeToggle />);

    await userEvent.click(screen.getByRole('button'));

    expect(root.dataset.theme).toBe('dark');
    expect(screen.getByRole('button')).toBeEnabled();
  });
});
