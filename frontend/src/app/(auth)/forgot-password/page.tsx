import type { Metadata } from 'next';
import Link from 'next/link';
import { ForgotPasswordForm } from '@/features/auth/forgot-password-form';
import { texts } from '@/shared/messages/texts';

export const metadata: Metadata = { title: texts.auth.forgotTitle };

export default function ForgotPasswordPage() {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-xl font-bold text-ink">{texts.auth.forgotTitle}</h1>
      <ForgotPasswordForm />
      <p className="text-sm">
        <Link href="/login" className="font-semibold text-link underline">
          {texts.auth.backToLogin}
        </Link>
      </p>
    </div>
  );
}
