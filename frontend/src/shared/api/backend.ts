import 'server-only';
import { networkError, toApiError } from './problem';

const DEFAULT_BACKEND_URL = 'http://localhost:8080';
const TIMEOUT_MS = 10_000;

export type BackendRequest = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** Access token. Each feature reads it from the session and passes it here. */
  token?: string;
};

function backendUrl(path: string): URL {
  // Only relative paths under /api/: "//host" or "https://host" would send the token to another server.
  if (!path.startsWith('/api/')) {
    throw new Error('Backend path must start with /api/');
  }
  return new URL(path, process.env.BACKEND_URL ?? DEFAULT_BACKEND_URL);
}

export async function backendFetch<T>(path: string, request: BackendRequest = {}): Promise<T> {
  const url = backendUrl(path);
  const headers = new Headers({ Accept: 'application/json' });
  if (request.body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }
  if (request.token) {
    headers.set('Authorization', `Bearer ${request.token}`);
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: request.method ?? 'GET',
      headers,
      body: request.body === undefined ? undefined : JSON.stringify(request.body),
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw networkError();
  }

  if (!response.ok) {
    throw await toApiError(response);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}
