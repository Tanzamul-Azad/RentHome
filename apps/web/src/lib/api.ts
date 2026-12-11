import type { Problem } from '@renthome/contracts';

/*
 * The one way the browser talks to the Django API. It sends cookies (session) and the CSRF token,
 * adds an Idempotency-Key to state-changing calls, and turns every failure into an ApiError with a
 * stable code, so screens map codes to bn/en messages and never show raw server text.
 */

const base = process.env.NEXT_PUBLIC_API_URL ?? '/api';

/**
 * Until the API exists, development (and `NEXT_PUBLIC_API_MOCKS=1` builds, used by the browser
 * tests) answer from MSW handlers in src/mocks. Production without an API URL gets real failures.
 */
export const usingMocks =
  process.env.NEXT_PUBLIC_API_MOCKS === '1' ||
  (process.env.NODE_ENV === 'development' && !process.env.NEXT_PUBLIC_API_URL);

let mocksReady: Promise<void> | null = null;
function ready(): Promise<void> {
  if (!usingMocks || typeof window === 'undefined') return Promise.resolve();
  mocksReady ??= import('@/mocks/browser').then((module) => module.startMocks());
  return mocksReady;
}

export type ApiErrorCode = Problem['code'] | 'OFFLINE' | 'NETWORK' | 'UNAVAILABLE' | 'BAD_RESPONSE';

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly problem: Problem | null;

  constructor(status: number, code: ApiErrorCode, problem: Problem | null = null) {
    super(code);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.problem = problem;
  }

  get retryAfter(): number | undefined {
    return this.problem?.retryAfter;
  }

  get attemptsLeft(): number | undefined {
    return this.problem?.attemptsLeft;
  }

  get ref(): string | undefined {
    return this.problem?.ref;
  }
}

function csrfToken(): string | undefined {
  if (typeof document === 'undefined') return undefined;
  return document.cookie
    .split('; ')
    .find((part) => part.startsWith('csrftoken='))
    ?.slice('csrftoken='.length);
}

/** One key per user action: pass the same key when retrying it, so the server never does it twice. */
export function newIdempotencyKey(): string {
  return crypto.randomUUID();
}

/**
 * Any schema from packages/contracts (Zod; only safeParse is used here), or a small hand-written
 * check where a page must not load Zod (the header's session check runs on every page).
 */
export interface Schema<T> {
  safeParse(value: unknown): { success: true; data: T } | { success: false };
}

interface Options<T> {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  schema: Schema<T>;
  idempotencyKey?: string;
  signal?: AbortSignal;
}

/*
 * Error bodies are read without Zod, because every page loads this file. Only the fields the
 * screens use are trusted; an unknown code falls through to the generic message.
 */
function toProblem(value: unknown): Problem | null {
  if (typeof value !== 'object' || value === null) return null;
  const body = value as Record<string, unknown>;
  if (typeof body.status !== 'number' || typeof body.code !== 'string') return null;
  const number = (key: string) => (typeof body[key] === 'number' ? (body[key] as number) : undefined);
  const text = (key: string) => (typeof body[key] === 'string' ? (body[key] as string) : undefined);
  const problem: Problem = { status: body.status, code: body.code as Problem['code'] };
  const retryAfter = number('retryAfter');
  const attemptsLeft = number('attemptsLeft');
  const ref = text('ref');
  if (retryAfter !== undefined) problem.retryAfter = retryAfter;
  if (attemptsLeft !== undefined) problem.attemptsLeft = attemptsLeft;
  if (ref !== undefined) problem.ref = ref;
  return problem;
}

export async function api<T>(path: string, { method = 'GET', body, schema, idempotencyKey, signal }: Options<T>): Promise<T> {
  await ready();
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (method !== 'GET') {
    const token = csrfToken();
    if (token) headers['X-CSRFToken'] = token;
    headers['Idempotency-Key'] = idempotencyKey ?? newIdempotencyKey();
  }

  let response: Response;
  try {
    response = await fetch(`${base}${path}`, {
      method,
      headers,
      credentials: 'include',
      body: body === undefined ? null : JSON.stringify(body),
      ...(signal ? { signal } : {}),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError(0, typeof navigator !== 'undefined' && !navigator.onLine ? 'OFFLINE' : 'NETWORK');
  }

  if (!response.ok) {
    const problem = toProblem(await response.json().catch(() => null));
    if (problem) throw new ApiError(response.status, problem.code, problem);
    throw new ApiError(response.status, response.status === 404 || response.status >= 500 ? 'UNAVAILABLE' : 'BAD_RESPONSE');
  }

  const parsed = schema.safeParse(response.status === 204 ? {} : await response.json().catch(() => null));
  if (!parsed.success) throw new ApiError(response.status, 'BAD_RESPONSE');
  return parsed.data;
}
