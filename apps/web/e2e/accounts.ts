import { randomInt, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, request as playwright, type APIRequestContext, type Page } from '@playwright/test';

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

export async function call(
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

export async function signUp(api: APIRequestContext, firstName: string): Promise<string> {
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

/** Signs this browser in as a sample person of a group (seed_sample): the first, or by `id`. */
async function signedInAsSample(page: Page, group: SampleGroup, id?: string) {
  const seed = join(__dirname, '../../api/seed/sample-accounts.json');
  const people = JSON.parse(readFileSync(seed, 'utf8')) as Record<
    SampleGroup,
    Record<string, { id: string; email: string }>
  >;
  const to = Object.values(people[group]).find((one) => !id || one.id === id)?.email;
  if (!to) throw new Error(`No sample ${id ?? group} in the seed file`);
  const api = page.context().request;
  await api.get('/api/v1/auth/session');
  // Tests share these people, and a second request for a code ends the first one's.
  await expect(async () => {
    await call(api, 'POST', '/v1/auth/otp/request', { channel: 'email', to });
    const code = testAccounts.code;
    await call(api, 'POST', '/v1/auth/otp/verify', { channel: 'email', to, code });
  }).toPass({ timeout: 15_000 });
}

/** A lister who has approved places. */
export const signedInAsLister = (page: Page) => signedInAsSample(page, 'listers');

/** A reviewer, who checks places and complaints in the console. */
export const signedInAsReviewer = (page: Page) => signedInAsSample(page, 'staff');

/** An admin, who may do everything in the console. */
export const signedInAsAdmin = (page: Page) => signedInAsSample(page, 'staff', 'u-staff-admin');

/** Someone else, signed in outside this browser with a finished profile. */
export async function someoneElse(baseURL: string, prefix = 'Test') {
  const api = await playwright.newContext({ baseURL });
  const name = uniqueName(prefix);
  await signUp(api, name);
  return {
    name,
    state: () => api.storageState(),
    call: (method: string, path: string, body?: unknown) => call(api, method, path, body),
    /** The status alone, for what should be refused. */
    status: async (path: string) => (await api.get(`/api${path}`)).status(),
    close: () => api.dispose(),
  };
}

/** A name no other test uses, to find one person among many. */
export function uniqueName(prefix: string): string {
  const letters = Array.from({ length: 7 }, () => String.fromCharCode(97 + randomInt(0, 26)));
  return prefix + letters.join('');
}

/** A complete place that a new owner sent for review, without photos. Returns the owner's name. */
export async function waitingPlace(baseURL: string): Promise<string> {
  const api = await playwright.newContext({ baseURL });
  const owner = uniqueName('Test');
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
      authority: 'owner',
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
