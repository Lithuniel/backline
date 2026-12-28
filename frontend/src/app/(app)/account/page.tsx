import type { Metadata } from 'next';
import Link from 'next/link';
import { logoutAction } from '@/features/auth/actions';
import { isReadOnlySession } from '@/features/auth/demo-session';
import { texts } from '@/shared/messages/texts';
import { PRIVACY_PATH } from '@/shared/navigation/paths';
import { Card } from '@/shared/ui/card';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';

export const metadata: Metadata = { title: texts.account.title };

export default async function AccountPage() {
  const readOnly = await isReadOnlySession();

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-bold text-ink">{texts.account.title}</h1>
      <Card>
        <ConfirmDialog
          triggerLabel={texts.account.logout}
          title={texts.account.logoutTitle}
          description={readOnly ? texts.demo.logoutBody : texts.account.logoutBody}
          confirmLabel={texts.account.logout}
          action={logoutAction}
          tone="primary"
        />
      </Card>
      <Link
        href={PRIVACY_PATH}
        className="inline-flex min-h-touch items-center self-start font-semibold text-link underline"
      >
        {texts.privacy.link}
      </Link>
    </div>
  );
}
