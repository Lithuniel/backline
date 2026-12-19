import type { Metadata } from 'next';
import Link from 'next/link';
import { LoginForm } from '@/features/auth/login-form';
import { texts } from '@/shared/messages/texts';
import { safeNextPath } from '@/shared/navigation/safe-path';

export const metadata: Metadata = { title: texts.auth.loginTitle };

type LoginPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { next } = await searchParams;
  const nextPath = typeof next === 'string' ? safeNextPath(next) : undefined;
  const registerHref = nextPath ? `/register?next=${encodeURIComponent(nextPath)}` : '/register';

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-ink text-xl font-bold">{texts.auth.loginTitle}</h1>
      <LoginForm next={nextPath} />
      <p className="text-ink-soft text-sm">
        {texts.auth.noAccount}{' '}
        <Link href={registerHref} className="text-link font-semibold underline">
          {texts.auth.goToRegister}
        </Link>
      </p>
    </div>
  );
}
