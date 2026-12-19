'use client';

import { useActionState } from 'react';
import { texts } from '@/shared/messages/texts';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { type AuthFormState, registerAction } from './actions';

const initialState: AuthFormState = {};

export function RegisterForm({ next }: { next?: string }) {
  const [state, formAction, isPending] = useActionState(registerAction, initialState);

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      {state.message && <Alert tone="error">{state.message}</Alert>}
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
        {texts.auth.submitRegister}
      </Button>
    </form>
  );
}
