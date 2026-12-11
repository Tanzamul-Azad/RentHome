/** Synthetic test values for the mock API (never real people). Documented in mocks/README.md. */
export const mockAccounts = {
  /** The code that works for any number or email. */
  code: '123456',
  /** A code that always answers "expired". */
  expiredCode: '000000',
  /** A returning user: signing in with this number or email skips sign-up. */
  phone: '01711111111',
  email: 'returning@example.com',
  password: 'bharaghor-test-only',
  firstName: 'Nadia',
  /** Asking for a code for this number answers "too many requests". */
  rateLimitedPhone: '01700000000',
} as const;
