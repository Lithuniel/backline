import { type NextRequest, NextResponse } from 'next/server';
import { getAccessToken } from '@/features/auth/session-cookies';
import { errorResponse, MAX_UPLOAD_BYTES, photosBackendPath } from '@/features/photos/photo-routes';
import { backendUpload } from '@/shared/api/backend';
import { ApiError } from '@/shared/api/problem';

type Params = { params: Promise<{ equipmentId: string }> };

function declaredLength(request: NextRequest): number | undefined {
  const header = request.headers.get('Content-Length');
  if (header === null || !/^\d+$/.test(header)) {
    return undefined;
  }
  return Number(header);
}

async function readFile(request: NextRequest): Promise<File> {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    throw new ApiError('VALIDATION_ERROR', 400);
  }
  const file = form.get('file');
  if (!(file instanceof File)) {
    throw new ApiError('VALIDATION_ERROR', 400);
  }
  return file;
}

export async function POST(request: NextRequest, { params }: Params): Promise<NextResponse> {
  const token = await getAccessToken();
  if (!token) {
    return errorResponse(new ApiError('UNAUTHENTICATED', 401));
  }
  try {
    const { equipmentId } = await params;
    const path = photosBackendPath(equipmentId);

    const length = declaredLength(request);
    if (length === undefined) {
      throw new ApiError('LENGTH_REQUIRED', 411);
    }
    if (length > MAX_UPLOAD_BYTES) {
      throw new ApiError('FILE_TOO_LARGE', 413);
    }

    const file = await readFile(request);
    const form = new FormData();
    form.append('file', file, file.name);

    const photo = await backendUpload<unknown>(path, form, token);
    return NextResponse.json(photo, { status: 201, headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return errorResponse(error);
  }
}
