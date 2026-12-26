'use server';

import { cookies } from 'next/headers';
import { parseTheme } from './theme';
import { writeTheme } from './theme-cookie';

export async function saveThemeAction(value: unknown): Promise<void> {
  const theme = parseTheme(value);
  if (theme) {
    writeTheme(await cookies(), theme);
  }
}
