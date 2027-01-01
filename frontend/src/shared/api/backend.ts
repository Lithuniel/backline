import 'server-only';
import { ApiError, networkError, toApiError, UNKNOWN_ERROR } from './problem';

const DEFAULT_BACKEND_URL = 'http://localhost:8080';
const TIMEOUT_MS = 10_000;
const UPLOAD_TIMEOUT_MS = 60_000;
const STREAM_TIMEOUT_MS = 30_000;

export type BackendRequest = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  token?: string;
  clientIp?: string;
};

function backendBaseUrl(): string {
  const url = process.env.BACKEND_URL;
  if (url) {
    return url;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('BACKEND_URL is not set');
  }
  return DEFAULT_BACKEND_URL;
}

function backendUrl(path: string): URL {
  if (!path.startsWith('/api/')) {
    throw new Error('Backend path must start with /api/');
  }
  return new URL(path, backendBaseUrl());
}

function baseHeaders(accept: string, token?: string): Headers {
  const headers = new Headers({ Accept: accept });
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  return headers;
}

async function send(url: URL, init: RequestInit, timeoutMs: number): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw networkError();
  }
  if (!response.ok) {
    throw await toApiError(response);
  }
  return response;
}

async function readJson<T>(response: Response): Promise<T> {
  if (response.status === 202 || response.status === 204) {
    return undefined as T;
  }
  try {
    return (await response.json()) as T;
  } catch {
    throw new ApiError(UNKNOWN_ERROR, response.status);
  }
}

export async function backendFetch<T>(path: string, request: BackendRequest = {}): Promise<T> {
  const url = backendUrl(path);
  const headers = baseHeaders('application/json', request.token);
  if (request.body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }
  if (request.clientIp) {
    headers.set('X-Client-IP', request.clientIp);
  }
  const response = await send(
    url,
    {
      method: request.method ?? 'GET',
      headers,
      body: request.body === undefined ? undefined : JSON.stringify(request.body),
    },
    TIMEOUT_MS,
  );
  return readJson<T>(response);
}

export async function backendUpload<T>(path: string, form: FormData, token: string): Promise<T> {
  const url = backendUrl(path);
  const response = await send(
    url,
    { method: 'POST', headers: baseHeaders('application/json', token), body: form },
    UPLOAD_TIMEOUT_MS,
  );
  return readJson<T>(response);
}

export async function backendStream(path: string, token: string): Promise<Response> {
  const url = backendUrl(path);
  return send(url, { method: 'GET', headers: baseHeaders('*/*', token) }, STREAM_TIMEOUT_MS);
}
