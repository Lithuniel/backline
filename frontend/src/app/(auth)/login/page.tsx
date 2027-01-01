import type { Metadata } from 'next';
import Link from 'next/link';
import { DemoButton } from '@/features/auth/demo-button';
import { isDemoEnabled } from '@/features/auth/demo-session';
import { LoginForm } from '@/features/auth/login-form';
import { texts } from '@/shared/messages/texts';
import { FORGOT_PASSWORD_PATH, PRIVACY_PATH } from '@/shared/navigation/paths';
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
      <h1 className="text-xl font-bold text-ink">{texts.auth.loginTitle}</h1>
      <LoginForm next={nextPath} />
      <p className="text-sm">
        <Link href={FORGOT_PASSWORD_PATH} className="font-semibold text-link underline">
          {texts.auth.forgotLink}
        </Link>
      </p>
      <p className="text-sm text-ink-soft">
        {texts.auth.noAccount}{' '}
        <Link href={registerHref} className="font-semibold text-link underline">
          {texts.auth.goToRegister}
        </Link>
      </p>
      {isDemoEnabled() && <DemoButton />}
      <p className="text-sm">
        <Link href={PRIVACY_PATH} className="font-semibold text-link underline">
          {texts.privacy.link}
        </Link>
      </p>
    </div>
  );
}
