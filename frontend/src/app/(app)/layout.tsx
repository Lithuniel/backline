import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { DemoBanner } from '@/features/auth/demo-banner';
import { isReadOnlySession } from '@/features/auth/demo-session';
import { getAccessToken } from '@/features/auth/session-cookies';
import { ThemeToggle } from '@/features/theme/theme-toggle';
import { texts } from '@/shared/messages/texts';
import { BottomNav } from '@/shared/ui/bottom-nav';
const navItems = [
  { href: '/', label: texts.nav.equipment },
  { href: '/account', label: texts.nav.account },
];
export default async function AppLayout({ children }: { children: ReactNode }) {
  if (!(await getAccessToken())) {
    redirect('/login');
  }
  const readOnly = await isReadOnlySession();

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b-2 border-accent bg-brand text-on-brand">
        <div className="mx-auto flex min-h-16 max-w-5xl items-center justify-between gap-4 px-4">
          <Link href="/" className="flex min-h-touch items-center">
            <Image
              src="/brand/backline-logo-dark.svg"
              alt={texts.app.name}
              width={118}
              height={36}
              priority
            />
          </Link>
          <div className="flex items-center gap-2">
            {!readOnly && (
              <Link
                href="/equipment/new"
                className="inline-flex min-h-touch items-center rounded-control bg-accent px-4 text-sm font-bold whitespace-nowrap text-on-accent"
              >
                <span aria-hidden="true" className="min-[375px]:hidden">
                  + {texts.equipment.addShort}
                </span>
                <span className="max-[375px]:sr-only">+ {texts.equipment.add}</span>
              </Link>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>
      {readOnly && <DemoBanner />}
      <main className="mx-auto w-full max-w-5xl px-4 pt-6 pb-28">{children}</main>
      <BottomNav label={texts.nav.label} items={navItems} />
    </div>
  );
}
