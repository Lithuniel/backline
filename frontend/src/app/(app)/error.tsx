'use client';

import { texts } from '@/shared/messages/texts';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';

type ErrorPageProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ErrorPage({ reset }: ErrorPageProps) {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold text-ink">{texts.states.errorTitle}</h1>
      <Alert tone="error">{texts.states.errorBody}</Alert>
      <Button variant="secondary" onClick={reset}>
        {texts.states.retry}
      </Button>
    </div>
  );
}
