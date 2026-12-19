import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { getAccessToken } from '@/features/auth/session-cookies';
import { texts } from '@/shared/messages/texts';
import { BottomNav } from '@/shared/ui/bottom-nav';

const navItems = [
  { href: '/', label: texts.nav.equipment },
  { href: '/account', label: texts.nav.account },
];

/** Private area. proxy.ts already guards it; the check here is a second line of defence. */
export default async function AppLayout({ children }: { children: ReactNode }) {
  if (!(await getAccessToken())) {
    redirect('/login');
  }

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 bg-brand text-on-brand">
        <div className="mx-auto flex min-h-14 max-w-2xl items-center px-4">
          <span className="text-lg font-extrabold tracking-tight">{texts.app.name}</span>
        </div>
      </header>
      {/* Bottom padding so the fixed navigation never covers the content. */}
      <main className="mx-auto w-full max-w-2xl px-4 pt-6 pb-28">{children}</main>
      <BottomNav label={texts.nav.label} items={navItems} />
    </div>
  );
}
