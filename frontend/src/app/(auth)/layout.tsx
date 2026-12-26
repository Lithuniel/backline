import type { ReactNode } from 'react';
import { texts } from '@/shared/messages/texts';
import { Card } from '@/shared/ui/card';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 px-4 py-10">
      <p className="text-center text-2xl font-extrabold tracking-tight text-ink">
        {texts.app.name}
      </p>
      <Card>{children}</Card>
      <p className="text-center text-sm text-ink-soft">{texts.demo.portfolioNotice}</p>
    </main>
  );
}
