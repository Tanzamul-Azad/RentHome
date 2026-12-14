import { randomInt, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { request as playwright, type APIRequestContext, type Page } from '@playwright/test';

/**
 * Synthetic test values that the local API accepts (apps/api/seed/sample-accounts.json and
 * AUTH_TEST_CODE in infra/docker/compose.yaml). Never real people.
 */
export const testAccounts = {
  /** Every sign-in code is this in development. */
  code: '123456',
  /** The returning account: signing in with it skips sign-up. */
  email: 'returning@example.com',
  password: 'bharaghor-test-only',
  firstName: 'Nadia',
} as const;

/**
 * A number no other test uses, so parallel tests never share a code.
 * 019 is a real operator prefix; the rest is random, and the local API sends no SMS.
 */
export function newPhone(): string {
  return `019${String(randomInt(0, 100_000_000)).padStart(8, '0')}`;
}

async function call(
  api: APIRequestContext,
  method: string,
  path: string,
  body?: unknown,
): Promise<unknown> {
  const { cookies } = await api.storageState();
  const csrf = cookies.find((cookie) => cookie.name === 'csrftoken')?.value ?? '';
  const response = await api.fetch(`/api${path}`, {
    method,
    headers: { 'X-CSRFToken': csrf, 'Idempotency-Key': randomUUID() },
    ...(body === undefined ? {} : { data: body }),
  });
  if (!response.ok()) throw new Error(`${method} ${path} answered ${response.status()}`);
  return response.status() === 204 ? null : response.json();
}

async function signUp(api: APIRequestContext, firstName: string): Promise<string> {
  await api.get('/api/v1/auth/session');
  const to = newPhone();
  await call(api, 'POST', '/v1/auth/otp/request', { channel: 'sms', to });
  await call(api, 'POST', '/v1/auth/otp/verify', { channel: 'sms', to, code: testAccounts.code });
  await call(api, 'POST', '/v1/me/profile', {
    firstName,
    lastName: '',
    intent: 'find',
    gender: 'unsaid',
    occupation: null,
    institution: null,
    adult: true,
    terms: true,
  });
  return to;
}

/**
 * Signs this browser in as a new renter with a finished profile, through the API, and saves
 * `saved` in order (the last is the newest). The sign-in screens are tested in auth.spec.ts.
 */
export async function signedIn(
  page: Page,
  { saved = [], places = [] }: { saved?: string[]; places?: Record<string, unknown>[] } = {},
) {
  const api = page.context().request;
  await signUp(api, 'Test');
  for (const id of saved) await call(api, 'PUT', `/v1/me/saved/${id}`);
  for (const draft of places) await call(api, 'POST', '/v1/me/places', draft);
}

/** Signs this browser in as the first sample lister (seed_sample), who has approved places. */
export async function signedInAsLister(page: Page) {
  const seed = join(__dirname, '../../api/seed/sample-accounts.json');
  const people = JSON.parse(readFileSync(seed, 'utf8')) as {
    listers: Record<string, { email: string }>;
  };
  const to = Object.values(people.listers)[0]?.email;
  if (!to) throw new Error('No sample lister in the seed file');
  const api = page.context().request;
  await api.get('/api/v1/auth/session');
  await call(api, 'POST', '/v1/auth/otp/request', { channel: 'email', to });
  await call(api, 'POST', '/v1/auth/otp/verify', { channel: 'email', to, code: testAccounts.code });
}

/** An account with a finished profile for a new number, made outside this browser. */
export async function existingAccount(baseURL: string, firstName: string): Promise<string> {
  const api = await playwright.newContext({ baseURL });
  try {
    return await signUp(api, firstName);
  } finally {
    await api.dispose();
  }
}
