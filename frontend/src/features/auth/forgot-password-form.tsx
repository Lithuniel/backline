'use client';

import { useActionState } from 'react';
import { texts } from '@/shared/messages/texts';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { type AuthFormState, forgotPasswordAction } from './actions';

const initialState: AuthFormState = {};

export function ForgotPasswordForm() {
  const [state, formAction, isPending] = useActionState(forgotPasswordAction, initialState);

  if (state.done) {
    return <Alert tone="success">{texts.auth.forgotDone}</Alert>;
  }

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <p className="text-sm text-ink-soft">{texts.auth.forgotBody}</p>
      {state.message && <Alert tone="error">{state.message}</Alert>}
      <Field
        label={texts.auth.email}
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        maxLength={254}
        defaultValue={state.values?.email}
        error={state.fieldErrors?.email}
      />
      <Button type="submit" pending={isPending} pendingLabel={texts.auth.pending}>
        {texts.auth.forgotSubmit}
      </Button>
    </form>
  );
}
