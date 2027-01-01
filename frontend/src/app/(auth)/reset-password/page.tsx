import type { Metadata } from 'next';
import { ResetPasswordForm } from '@/features/auth/reset-password-form';
import { texts } from '@/shared/messages/texts';

export const metadata: Metadata = { title: texts.auth.resetTitle };

export default function ResetPasswordPage() {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-xl font-bold text-ink">{texts.auth.resetTitle}</h1>
      <ResetPasswordForm />
    </div>
  );
}
