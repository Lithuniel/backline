import 'server-only';
import { type BackendRequest, backendFetch } from '@/shared/api/backend';
import { ApiError } from '@/shared/api/problem';
import { getAccessToken } from './session-cookies';

export async function authorizedFetch<T>(
  path: string,
  request: Omit<BackendRequest, 'token'> = {},
): Promise<T> {
  const token = await getAccessToken();
  if (!token) {
    throw new ApiError('UNAUTHENTICATED', 401);
  }
  return backendFetch<T>(path, { ...request, token });
}
