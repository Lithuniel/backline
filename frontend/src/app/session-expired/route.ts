import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { clearSession } from '@/features/auth/session-cookies';
import { listEquipment } from '@/features/equipment/equipment-api';
import { ApiError } from '@/shared/api/problem';

function redirectTo(path: string): NextResponse {
  return new NextResponse(null, { status: 307, headers: { Location: path } });
}

export async function GET(): Promise<NextResponse> {
  try {
    await listEquipment({ page: 0, size: 1 });
  } catch (error) {
    if (error instanceof ApiError && error.code === 'UNAUTHENTICATED') {
      clearSession(await cookies());
      return redirectTo('/login');
    }
  }
  return redirectTo('/');
}
