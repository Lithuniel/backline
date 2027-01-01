'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { messageFor } from '@/shared/messages/errors';
import { texts } from '@/shared/messages/texts';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { type AuthFormState, confirmRegistrationAction } from './actions';
import { useLinkToken } from './use-link-token';

const initialState: AuthFormState = {};

export function ConfirmAccountForm({ next }: { next?: string }) {
  const token = useLinkToken();
  const [state, formAction, isPending] = useActionState(confirmRegistrationAction, initialState);

  if (token === undefined) {
    return <p className="text-sm text-ink-soft">{texts.states.loading}</p>;
  }
  if (token === null) {
    return (
      <>
        <Alert tone="error">{messageFor('INVALID_TOKEN')}</Alert>
        <p className="text-sm">
          <Link href="/register" className="font-semibold text-link underline">
            {texts.auth.requestNewLink}
          </Link>
        </p>
      </>
    );
  }

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      {state.message && <Alert tone="error">{state.message}</Alert>}
      <input type="hidden" name="token" value={token} />
      {next && <input type="hidden" name="next" value={next} />}
      <Field
        label={texts.auth.displayName}
        name="displayName"
        autoComplete="name"
        required
        maxLength={100}
        defaultValue={state.values?.displayName}
        error={state.fieldErrors?.displayName}
      />
      <Field
        label={texts.auth.password}
        name="password"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
        hint={texts.auth.passwordHint}
        error={state.fieldErrors?.password}
      />
      <Button type="submit" pending={isPending} pendingLabel={texts.auth.pending}>
        {texts.auth.confirmSubmit}
      </Button>
    </form>
  );
}
