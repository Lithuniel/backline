import type { Metadata, Viewport } from 'next';
import { IBM_Plex_Mono, Manrope } from 'next/font/google';
import type { ReactNode } from 'react';
import { themeColorsFor } from '@/features/theme/theme';
import { getTheme } from '@/features/theme/theme-cookie';
import { texts } from '@/shared/messages/texts';
import './globals.css';

const manrope = Manrope({
  subsets: ['latin'],
  variable: '--font-manrope',
  display: 'swap',
});

const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-plex-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: { default: texts.app.name, template: `%s · ${texts.app.name}` },
  description: texts.app.description,
};

export async function generateViewport(): Promise<Viewport> {
  return {
    width: 'device-width',
    initialScale: 1,
    themeColor: themeColorsFor(await getTheme()),
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="es"
      data-theme={await getTheme()}
      className={`${manrope.variable} ${plexMono.variable}`}
    >
      <body className="min-h-dvh font-sans antialiased">{children}</body>
    </html>
  );
}
