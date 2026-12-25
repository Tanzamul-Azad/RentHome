import type { AccountDetails, AuthErrorCode, SessionUser } from '@renthome/contracts';
import type { Locale } from '@renthome/i18n/locales';
import { mySearch } from '@/features/account/my-search';
import { searchHref } from '@/features/search/href';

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

/** After signing in: the page they came from, else their first search, else the list flow. */
export function destination(
  locale: Locale,
  next: string | null,
  user: SessionUser,
  details: AccountDetails | null,
): string {
  if (next) return next;
  if (user.intent === 'list') return `/${locale}/list`;
  return details ? searchHref(locale, mySearch(details)) : `/${locale}/search`;
}
