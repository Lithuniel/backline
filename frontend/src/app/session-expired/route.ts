import { cookies } from 'next/headers';
import { type NextRequest, NextResponse } from 'next/server';
import { clearSession } from '@/features/auth/session-cookies';
import { listEquipment } from '@/features/equipment/equipment-api';
import { ApiError } from '@/shared/api/problem';

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    await listEquipment({ page: 0, size: 1 });
  } catch (error) {
    if (error instanceof ApiError && error.code === 'UNAUTHENTICATED') {
      clearSession(await cookies());
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }
  return NextResponse.redirect(new URL('/', request.url));
}
