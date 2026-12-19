import Link from 'next/link';
import { texts } from '@/shared/messages/texts';

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-2xl font-bold text-ink">{texts.states.notFoundTitle}</h1>
      <p className="text-ink-soft">{texts.states.notFoundBody}</p>
      <Link
        href="/"
        className="inline-flex min-h-touch items-center rounded-control bg-primary px-5 font-semibold text-on-primary"
      >
        {texts.states.backHome}
      </Link>
    </main>
  );
}
