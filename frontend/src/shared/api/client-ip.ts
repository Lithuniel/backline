import 'server-only';
import { headers } from 'next/headers';

export async function clientIp(): Promise<string | undefined> {
  const forwarded = (await headers()).get('x-forwarded-for');
  return forwarded?.split(',').at(-1)?.trim() || undefined;
}
