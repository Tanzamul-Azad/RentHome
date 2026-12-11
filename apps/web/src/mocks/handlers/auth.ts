import { delay, http, HttpResponse } from 'msw';
import type { Problem, SessionUser } from '@renthome/contracts';
import { mockAccounts } from '../accounts';

/*
 * A stand-in for the Django auth endpoints, so every sign-in screen and error can be tried before
 * the API exists. State lives in this tab's localStorage. Test values are listed in mocks/README.md.
 */

const SESSION = 'mock.session';
const PENDING = 'mock.pending-code';

interface Pending {
  to: string;
  attempts: number;
}

const read = <T,>(key: string): T | null => {
  const raw = localStorage.getItem(key);
  return raw ? (JSON.parse(raw) as T) : null;
};
const write = (key: string, value: unknown) => localStorage.setItem(key, JSON.stringify(value));

const problem = (status: number, body: Omit<Problem, 'status'>) =>
  HttpResponse.json({ status, ...body }, { status, headers: { 'Content-Type': 'application/problem+json' } });

const mask = (to: string) =>
  to.includes('@') ? to.replace(/^(.).*(@.*)$/, '$1•••$2') : `${to.slice(0, 3)}•••••${to.slice(-3)}`;

function signIn(to: string) {
  const known = to === mockAccounts.phone || to === mockAccounts.email;
  const user: SessionUser = {
    id: `u-${to.slice(-4)}`,
    firstName: known ? mockAccounts.firstName : null,
    phoneMasked: to.includes('@') ? null : mask(to),
    email: to.includes('@') ? to : null,
    intent: known ? 'find' : null,
    profileComplete: known,
  };
  write(SESSION, user);
  return HttpResponse.json({ user, isNew: !known });
}

export const authHandlers = [
  http.get('/api/v1/auth/session', () => HttpResponse.json({ user: read<SessionUser>(SESSION) })),

  http.post('/api/v1/auth/otp/request', async ({ request }) => {
    await delay(700);
    const { to } = (await request.json()) as { to: string };
    if (to === mockAccounts.rateLimitedPhone) {
      return problem(429, { code: 'RATE_LIMITED', retryAfter: 90 });
    }
    write(PENDING, { to, attempts: 5 } satisfies Pending);
    return HttpResponse.json({ expiresIn: 300, resendIn: 60 });
  }),

  http.post('/api/v1/auth/otp/verify', async ({ request }) => {
    await delay(600);
    const { to, code } = (await request.json()) as { to: string; code: string };
    const pending = read<Pending>(PENDING);
    if (!pending || pending.to !== to || code === mockAccounts.expiredCode) {
      return problem(400, { code: 'CODE_EXPIRED' });
    }
    if (code !== mockAccounts.code) {
      const attempts = pending.attempts - 1;
      if (attempts <= 0) {
        localStorage.removeItem(PENDING);
        return problem(429, { code: 'TOO_MANY_ATTEMPTS', retryAfter: 300 });
      }
      write(PENDING, { ...pending, attempts });
      return problem(400, { code: 'WRONG_CODE', attemptsLeft: attempts });
    }
    localStorage.removeItem(PENDING);
    return signIn(to);
  }),

  http.post('/api/v1/auth/password', async ({ request }) => {
    await delay(700);
    const { email, password } = (await request.json()) as { email: string; password: string };
    if (email.toLowerCase() !== mockAccounts.email || password !== mockAccounts.password) {
      return problem(400, { code: 'INVALID_CREDENTIALS' });
    }
    return signIn(mockAccounts.email);
  }),

  http.post('/api/v1/auth/social/:provider', async ({ params }) => {
    await delay(900);
    return signIn(`${String(params.provider)}-user@example.com`);
  }),

  http.post('/api/v1/me/profile', async ({ request }) => {
    await delay(600);
    const user = read<SessionUser>(SESSION);
    if (!user) return problem(401, { code: 'NOT_SIGNED_IN' });
    const profile = (await request.json()) as { firstName: string; intent: SessionUser['intent'] };
    const next = { ...user, firstName: profile.firstName, intent: profile.intent, profileComplete: true };
    write(SESSION, next);
    return HttpResponse.json({ user: next });
  }),

  http.post('/api/v1/me/preferences', async () => {
    await delay(500);
    return new HttpResponse(null, { status: 204 });
  }),

  http.post('/api/v1/auth/signout', () => {
    localStorage.removeItem(SESSION);
    return new HttpResponse(null, { status: 204 });
  }),
];
