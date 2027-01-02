import 'server-only';
import { redirect } from 'next/navigation';
import { authorizedFetch } from '@/features/auth/authorized-fetch';
import { ApiError } from '@/shared/api/problem';
import type { Currency } from '@/shared/money/currencies';
import { SESSION_EXPIRED_PATH } from '@/shared/navigation/paths';
import type { Dashboard } from './types';

export async function loadDashboard(currency: Currency): Promise<Dashboard> {
  const params = new URLSearchParams({ currency });
  try {
    return await authorizedFetch<Dashboard>(`/api/v1/dashboard?${params.toString()}`);
  } catch (error) {
    if (error instanceof ApiError && error.code === 'UNAUTHENTICATED') {
      redirect(SESSION_EXPIRED_PATH);
    }
    throw error;
  }
}
