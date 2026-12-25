import { type NextRequest, NextResponse } from 'next/server';
import { getAccessToken } from '@/features/auth/session-cookies';
import { errorResponse, photoFileBackendPath } from '@/features/photos/photo-routes';
import { backendStream } from '@/shared/api/backend';
import { ApiError } from '@/shared/api/problem';

const IMAGE_TYPES = new Set(['image/jpeg', 'image/png']);

type Params = { params: Promise<{ equipmentId: string; photoId: string }> };

export async function GET(request: NextRequest, { params }: Params): Promise<NextResponse> {
  const token = await getAccessToken();
  if (!token) {
    return errorResponse(new ApiError('UNAUTHENTICATED', 401));
  }
  try {
    const { equipmentId, photoId } = await params;
    const size = request.nextUrl.searchParams.get('size');
    const upstream = await backendStream(photoFileBackendPath(equipmentId, photoId, size), token);

    const contentType = upstream.headers.get('Content-Type') ?? '';
    const headers = new Headers({
      'Content-Type': IMAGE_TYPES.has(contentType) ? contentType : 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, max-age=300',
    });
    const length = upstream.headers.get('Content-Length');
    if (length) {
      headers.set('Content-Length', length);
    }
    return new NextResponse(upstream.body, { status: 200, headers });
  } catch (error) {
    return errorResponse(error);
  }
}
