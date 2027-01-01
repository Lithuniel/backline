'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { messageFor } from '@/shared/messages/errors';
import { texts } from '@/shared/messages/texts';
import { FORGOT_PASSWORD_PATH } from '@/shared/navigation/paths';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { type AuthFormState, resetPasswordAction } from './actions';
import { useLinkToken } from './use-link-token';

const initialState: AuthFormState = {};

function TextLink({ href, children }: { href: string; children: string }) {
  return (
    <p className="text-sm">
      <Link href={href} className="font-semibold text-link underline">
        {children}
      </Link>
    </p>
  );
}

export function ResetPasswordForm() {
  const token = useLinkToken();
  const [state, formAction, isPending] = useActionState(resetPasswordAction, initialState);

  if (state.done) {
    return (
      <>
        <Alert tone="success">{texts.auth.resetDone}</Alert>
        <TextLink href="/login">{texts.auth.submitLogin}</TextLink>
      </>
    );
  }
  if (token === undefined) {
    return <p className="text-sm text-ink-soft">{texts.states.loading}</p>;
  }
  if (token === null) {
    return (
      <>
        <Alert tone="error">{messageFor('INVALID_TOKEN')}</Alert>
        <TextLink href={FORGOT_PASSWORD_PATH}>{texts.auth.requestNewLink}</TextLink>
      </>
    );
  }

  return (
    <>
      <form action={formAction} noValidate className="flex flex-col gap-4">
        {state.message && <Alert tone="error">{state.message}</Alert>}
        <input type="hidden" name="token" value={token} />
        <Field
          label={texts.auth.newPassword}
          name="newPassword"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          hint={texts.auth.passwordHint}
          error={state.fieldErrors?.newPassword}
        />
        <Button type="submit" pending={isPending} pendingLabel={texts.auth.pending}>
          {texts.auth.resetSubmit}
        </Button>
      </form>
      <TextLink href={FORGOT_PASSWORD_PATH}>{texts.auth.requestNewLink}</TextLink>
    </>
  );
}
