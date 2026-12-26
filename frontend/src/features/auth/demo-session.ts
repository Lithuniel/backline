import 'server-only';
import { getAccessToken } from './session-cookies';

export function isDemoEnabled(): boolean {
  return process.env.DEMO_ENABLED === 'true';
}

export function isReadOnlyToken(accessToken: string): boolean {
  try {
    const payload = Buffer.from(accessToken.split('.')[1] ?? '', 'base64url').toString('utf8');
    const claims: unknown = JSON.parse(payload);
    return (
      typeof claims === 'object' &&
      claims !== null &&
      'read_only' in claims &&
      claims.read_only === true
    );
  } catch {
    return false;
  }
}

export async function isReadOnlySession(): Promise<boolean> {
  const accessToken = await getAccessToken();
  return accessToken !== undefined && isReadOnlyToken(accessToken);
}
