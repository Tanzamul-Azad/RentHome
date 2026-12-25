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

type SampleGroup = 'listers' | 'staff';

/** Signs this browser in as the first sample person of a group (seed_sample). */
async function signedInAsSample(page: Page, group: SampleGroup) {
  const seed = join(__dirname, '../../api/seed/sample-accounts.json');
  const people = JSON.parse(readFileSync(seed, 'utf8')) as Record<
    SampleGroup,
    Record<string, { email: string }>
  >;
  const to = Object.values(people[group])[0]?.email;
  if (!to) throw new Error(`No sample ${group} in the seed file`);
  const api = page.context().request;
  await api.get('/api/v1/auth/session');
  await call(api, 'POST', '/v1/auth/otp/request', { channel: 'email', to });
  await call(api, 'POST', '/v1/auth/otp/verify', { channel: 'email', to, code: testAccounts.code });
}

/** A lister who has approved places. */
export const signedInAsLister = (page: Page) => signedInAsSample(page, 'listers');

/** A reviewer, who may use the review desk. */
export const signedInAsReviewer = (page: Page) => signedInAsSample(page, 'staff');

/** A complete place that a new owner sent for review, without photos. Returns the owner's name. */
export async function waitingPlace(baseURL: string): Promise<string> {
  const api = await playwright.newContext({ baseURL });
  const letters = Array.from({ length: 7 }, () => String.fromCharCode(97 + randomInt(0, 26)));
  const owner = `Test${letters.join('')}`;
  try {
    await signUp(api, owner);
    const place = (await call(api, 'POST', '/v1/me/places', {
      category: 'room',
      block: 'banasree-c',
      gender: 'any',
      rent: 6500,
      serviceCharge: 500,
      utilitiesEstimate: 600,
      advanceMonths: 1,
      availableFrom: '2027-02-01',
      floor: 3,
      floors: 6,
      bathroom: 'shared',
    })) as { id: string; version: number };
    await call(api, 'POST', `/v1/me/places/${place.id}/submit`, { version: place.version });
    return owner;
  } finally {
    await api.dispose();
  }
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
