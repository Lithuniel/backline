import 'server-only';
import { createHash } from 'node:crypto';
import { ApiError } from '@/shared/api/problem';
import { refresh } from './auth-api';
import type { TokenResponse } from './types';

export type RefreshResult =
  { ok: true; tokens: TokenResponse } | { ok: false; reason: 'invalid' | 'unavailable' };

const REUSE_WINDOW_MS = 10_000;

const renewals = new Map<string, { result: Promise<RefreshResult>; expiresAt: number }>();

function keyOf(refreshToken: string): string {
  return createHash('sha256').update(refreshToken).digest('hex');
}

function purgeExpired(now: number): void {
  for (const [key, entry] of renewals) {
    if (entry.expiresAt <= now) {
      renewals.delete(key);
    }
  }
}

async function callBackend(refreshToken: string): Promise<RefreshResult> {
  try {
    return { ok: true, tokens: await refresh(refreshToken) };
  } catch (error) {
    const rejected = error instanceof ApiError && error.status >= 400 && error.status < 500;
    return { ok: false, reason: rejected ? 'invalid' : 'unavailable' };
  }
}

export function refreshSession(refreshToken: string): Promise<RefreshResult> {
  const now = Date.now();
  purgeExpired(now);

  const key = keyOf(refreshToken);
  const existing = renewals.get(key);
  if (existing) {
    return existing.result;
  }

  const result = callBackend(refreshToken).then((outcome) => {
    if (!outcome.ok) {
      renewals.delete(key);
    }
    return outcome;
  });
  renewals.set(key, { result, expiresAt: now + REUSE_WINDOW_MS });
  return result;
}
