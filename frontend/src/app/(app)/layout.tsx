import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { DemoBanner } from '@/features/auth/demo-banner';
import { isReadOnlySession } from '@/features/auth/demo-session';
import { getAccessToken } from '@/features/auth/session-cookies';
import { ThemeToggle } from '@/features/theme/theme-toggle';
import { texts } from '@/shared/messages/texts';
import { EQUIPMENT_LIST_PATH } from '@/shared/navigation/paths';
import { BottomNav } from '@/shared/ui/bottom-nav';
const navItems = [
  { href: '/', label: texts.nav.home },
  { href: EQUIPMENT_LIST_PATH, label: texts.nav.equipment },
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
              width={151}
              height={46}
              priority
              className="h-9 w-auto min-[360px]:h-11.5"
            />
          </Link>
          <div className="flex items-center gap-2">
            {!readOnly && (
              <Link href="/equipment/new" className="group inline-flex min-h-touch items-center">
                <span className="inline-flex h-9 items-center rounded-control bg-accent px-3 text-sm font-bold whitespace-nowrap text-on-accent group-hover:opacity-90">
                  <span aria-hidden="true" className="sm:hidden">
                    + {texts.equipment.addShort}
                  </span>
                  <span className="max-sm:sr-only">+ {texts.equipment.add}</span>
                </span>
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
