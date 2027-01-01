import type { Metadata } from 'next';
import { ConfirmAccountForm } from '@/features/auth/confirm-account-form';
import { texts } from '@/shared/messages/texts';
import { safeNextPath } from '@/shared/navigation/safe-path';

export const metadata: Metadata = { title: texts.auth.confirmTitle };

type ConfirmAccountPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ConfirmAccountPage({ searchParams }: ConfirmAccountPageProps) {
  const { next } = await searchParams;
  const nextPath = typeof next === 'string' ? safeNextPath(next) : undefined;

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-xl font-bold text-ink">{texts.auth.confirmTitle}</h1>
      <p className="text-sm text-ink-soft">{texts.auth.confirmBody}</p>
      <ConfirmAccountForm next={nextPath} />
    </div>
  );
}
