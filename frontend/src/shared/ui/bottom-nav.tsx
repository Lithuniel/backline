'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export type NavItem = { href: string; label: string };

function isCurrentPage(pathname: string, href: string): boolean {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
}

export function BottomNav({ label, items }: { label: string; items: NavItem[] }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label={label}
      className="border-line bg-surface fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto flex max-w-2xl">
        {items.map((item) => {
          const isCurrent = isCurrentPage(pathname, item.href);
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={isCurrent ? 'page' : undefined}
                className={`min-h-touch flex items-center justify-center px-3 py-3 text-sm font-semibold ${isCurrent ? 'bg-nav-active text-on-nav-active' : 'text-ink-soft hover:text-ink'}`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
