import { z } from 'zod';

export const NETWORK_ERROR = 'NETWORK_ERROR';
export const UNKNOWN_ERROR = 'UNKNOWN_ERROR';

export type FieldErrors = Readonly<Record<string, string>>;

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly fieldErrors: FieldErrors;

  constructor(code: string, status: number, fieldErrors: FieldErrors = {}) {
    // Only the code and the status: the backend detail can contain personal data.
    super(`API error ${code} (${status})`);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

const fieldErrorSchema = z.object({ field: z.string(), message: z.string() });

const problemSchema = z.object({
  code: z.string().optional(),
  errors: z.array(z.unknown()).optional(),
});

export async function toApiError(response: Response): Promise<ApiError> {
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    return new ApiError(UNKNOWN_ERROR, response.status);
  }

  const problem = problemSchema.safeParse(body);
  if (!problem.success) {
    return new ApiError(UNKNOWN_ERROR, response.status);
  }

  // A Map, not an object literal: a field called "__proto__" must not touch any prototype.
  const fieldErrors = new Map<string, string>();
  for (const item of problem.data.errors ?? []) {
    const parsed = fieldErrorSchema.safeParse(item);
    if (parsed.success && !fieldErrors.has(parsed.data.field)) {
      fieldErrors.set(parsed.data.field, parsed.data.message);
    }
  }

  return new ApiError(
    problem.data.code ?? UNKNOWN_ERROR,
    response.status,
    Object.fromEntries(fieldErrors),
  );
}

export function networkError(): ApiError {
  return new ApiError(NETWORK_ERROR, 0);
}
