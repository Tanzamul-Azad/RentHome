import { afterEach, expect, test, vi } from 'vitest';
import { api, ApiError } from './api';

const anything = { safeParse: (data: unknown) => ({ success: true as const, data }) };
const answer = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const refused = () => answer(403, { status: 403, code: 'CSRF_FAILED' });

afterEach(() => {
  vi.unstubAllGlobals();
  document.cookie = 'csrftoken=; max-age=0';
});

test('a first visit without a token gets one and the write is sent again, once', async () => {
  const fetch = vi.fn(async (url: string, init: RequestInit) => {
    if (url.endsWith('/v1/auth/session')) {
      document.cookie = 'csrftoken=fresh';
      return answer(200, null);
    }
    const sent = init.headers as Record<string, string>;
    return sent['X-CSRFToken'] === 'fresh' ? answer(200, { done: true }) : refused();
  });
  vi.stubGlobal('fetch', fetch);

  await expect(
    api('/v1/reports', { method: 'POST', body: {}, schema: anything, idempotencyKey: 'one' }),
  ).resolves.toEqual({ done: true });
  const writes = fetch.mock.calls.filter(([url]) => url.endsWith('/v1/reports'));
  expect(
    writes.map(([, init]) => (init.headers as Record<string, string>)['Idempotency-Key']),
  ).toEqual(['one', 'one']);
});

test('a token refused twice is an error, not a loop', async () => {
  const fetch = vi.fn(async (url: string) =>
    url.endsWith('/v1/auth/session') ? answer(200, null) : refused(),
  );
  vi.stubGlobal('fetch', fetch);

  await expect(api('/v1/reports', { method: 'POST', schema: anything })).rejects.toEqual(
    expect.objectContaining<Partial<ApiError>>({ code: 'CSRF_FAILED' }),
  );
  expect(fetch).toHaveBeenCalledTimes(3);
});
