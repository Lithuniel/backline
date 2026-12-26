'use client';

import { useActionState } from 'react';
import { texts } from '@/shared/messages/texts';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { type AuthFormState, demoAction } from './actions';

const initialState: AuthFormState = {};

export function DemoButton() {
  const [state, formAction, isPending] = useActionState(demoAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-2 border-t border-line pt-5">
      {state.message && <Alert tone="error">{state.message}</Alert>}
      <Button
        type="submit"
        variant="secondary"
        pending={isPending}
        pendingLabel={texts.auth.pending}
      >
        {texts.demo.enter}
      </Button>
      <p className="text-center text-sm text-ink-soft">{texts.demo.enterHint}</p>
    </form>
  );
}
