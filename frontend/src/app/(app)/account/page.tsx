import type { Metadata } from 'next';
import { logoutAction } from '@/features/auth/actions';
import { texts } from '@/shared/messages/texts';
import { Card } from '@/shared/ui/card';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';

export const metadata: Metadata = { title: texts.account.title };

export default function AccountPage() {
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-bold text-ink">{texts.account.title}</h1>
      <Card>
        <ConfirmDialog
          triggerLabel={texts.account.logout}
          title={texts.account.logoutTitle}
          description={texts.account.logoutBody}
          confirmLabel={texts.account.logout}
          action={logoutAction}
          tone="primary"
        />
      </Card>
    </div>
  );
}
