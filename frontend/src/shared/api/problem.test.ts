import { describe, expect, test } from 'vitest';
import {
  ApiError,
  NETWORK_ERROR,
  networkError,
  toApiError,
  UNKNOWN_ERROR,
} from '@/shared/api/problem';

function problemResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/problem+json' },
  });
}

describe('toApiError', () => {
  test('It reads the code and the status of a ProblemDetail', async () => {
    const error = await toApiError(
      problemResponse(401, { status: 401, title: 'Unauthorized', code: 'INVALID_CREDENTIALS' }),
    );

    expect(error).toBeInstanceOf(ApiError);
    expect(error.code).toBe('INVALID_CREDENTIALS');
    expect(error.status).toBe(401);
    expect(error.fieldErrors).toEqual({});
  });

  test('It keeps the first error of each field', async () => {
    const error = await toApiError(
      problemResponse(400, {
        code: 'VALIDATION_ERROR',
        errors: [
          { field: 'email', message: 'must be a well-formed email address' },
          { field: 'email', message: 'size must be between 0 and 254' },
          { field: 'password', message: 'must not be blank' },
        ],
      }),
    );

    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.fieldErrors).toEqual({
      email: 'must be a well-formed email address',
      password: 'must not be blank',
    });
  });

  test('It ignores malformed field errors', async () => {
    const error = await toApiError(
      problemResponse(400, { code: 'VALIDATION_ERROR', errors: [{ field: 1 }, 'x'] }),
    );

    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.fieldErrors).toEqual({});
  });

  test('It uses UNKNOWN_ERROR when the body has no code', async () => {
    const error = await toApiError(problemResponse(500, { title: 'Internal error' }));

    expect(error.code).toBe(UNKNOWN_ERROR);
    expect(error.status).toBe(500);
  });

  test('It uses UNKNOWN_ERROR when the body is not JSON', async () => {
    const error = await toApiError(new Response('<html>Bad gateway</html>', { status: 502 }));

    expect(error.code).toBe(UNKNOWN_ERROR);
    expect(error.status).toBe(502);
  });

  test('It does not put the backend detail in the error message', async () => {
    const error = await toApiError(
      problemResponse(409, { code: 'EMAIL_ALREADY_REGISTERED', detail: 'ana@example.com exists' }),
    );

    expect(error.message).not.toContain('ana@example.com');
  });
});

describe('networkError', () => {
  test('It has the NETWORK_ERROR code and no status', () => {
    const error = networkError();

    expect(error.code).toBe(NETWORK_ERROR);
    expect(error.status).toBe(0);
  });
});
