import type { AccountDetails, AuthErrorCode, SessionUser } from '@findspace/contracts';
import type { Locale } from '@findspace/i18n/locales';

export const steps = ['start', 'code', 'email', 'about', 'looking'] as const;
export type Step = (typeof steps)[number];

export const isStep = (value: string | null): value is Step => steps.includes(value as Step);

/** How a trip to Google ended without signing in (`?google=…`, set by the API's callback). */
const googleProblems: Record<string, AuthErrorCode> = {
  cancelled: 'PROVIDER_CANCELLED',
  suspended: 'ACCOUNT_SUSPENDED',
  email: 'EMAIL_NOT_VOUCHED',
};

export const googleProblem = (ended: string | null): AuthErrorCode | null =>
  ended && ended !== 'done' ? (googleProblems[ended] ?? 'PROVIDER_FAILED') : null;

/** Only same-site pages in this language, so a crafted link cannot send people elsewhere. */
export function safeNext(value: string | null, locale: Locale): string | null {
  return value &&
    value.startsWith(`/${locale}/`) &&
    !value.startsWith('//') &&
    !value.includes('/signin') &&
    !value.includes('/signup')
    ? value
    : null;
}

/** "017 ••••• 678": the number the person typed, masked for display (the API masks its own copy). */
export function maskPhone(digits: string): string {
  return `${digits.slice(0, 3)} ••••• ${digits.slice(-3)}`;
}

/** The results page, unless something started there still has to finish (features/saved/intents). */
const isResults = (page: string, locale: Locale) =>
  page.startsWith(`/${locale}/search`) && !/[?&](save|alert)=/.test(page);

/**
 * After signing in: the page they came from, else the list flow, else the search their answers
 * describe. Answers given just now also win over the results page they signed up from.
 */
export function destination(
  locale: Locale,
  next: string | null,
  user: SessionUser,
  details: AccountDetails | null,
): string {
  const own = details?.search ?? user.search;
  const answered = details !== null && /(^|&)(type|area|max|by)=/.test(details.search);
  if (next && !(answered && isResults(next, locale))) return next;
  if (user.intent === 'list') return `/${locale}/list`;
  return `/${locale}/search${own && `?${own}`}`;
}
