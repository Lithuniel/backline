export type Theme = 'light' | 'dark';

const PAGE_COLORS: Record<Theme, string> = { light: '#f3ede8', dark: '#191715' };

export function parseTheme(value: unknown): Theme | undefined {
  return value === 'light' || value === 'dark' ? value : undefined;
}

export function themeColorsFor(theme: Theme | undefined) {
  if (theme) {
    return PAGE_COLORS[theme];
  }
  return [
    { media: '(prefers-color-scheme: light)', color: PAGE_COLORS.light },
    { media: '(prefers-color-scheme: dark)', color: PAGE_COLORS.dark },
  ];
}
