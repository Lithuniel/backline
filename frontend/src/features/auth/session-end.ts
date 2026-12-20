import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { clearSession } from './session-cookies';

export async function endRejectedSession(): Promise<never> {
  clearSession(await cookies());
  redirect('/login');
}
