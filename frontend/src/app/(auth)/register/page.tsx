import type { Metadata } from 'next';
import Link from 'next/link';
import { RegisterForm } from '@/features/auth/register-form';
import { texts } from '@/shared/messages/texts';
import { PRIVACY_PATH } from '@/shared/navigation/paths';
import { safeNextPath } from '@/shared/navigation/safe-path';

export const metadata: Metadata = { title: texts.auth.registerTitle };

type RegisterPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  const { next } = await searchParams;
  const nextPath = typeof next === 'string' ? safeNextPath(next) : undefined;
  const loginHref = nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : '/login';

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-xl font-bold text-ink">{texts.auth.registerTitle}</h1>
      <RegisterForm next={nextPath} />
      <p className="text-sm text-ink-soft">
        {texts.auth.haveAccount}{' '}
        <Link href={loginHref} className="font-semibold text-link underline">
          {texts.auth.goToLogin}
        </Link>
      </p>
      <p className="text-sm text-ink-soft">
        {texts.auth.privacyNote}{' '}
        <Link href={PRIVACY_PATH} className="font-semibold text-link underline">
          {texts.privacy.link}
        </Link>
      </p>
    </div>
  );
}
