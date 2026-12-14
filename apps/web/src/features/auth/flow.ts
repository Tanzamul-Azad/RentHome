import type { PreferencesInput, SessionUser } from '@renthome/contracts';
import { searchQueryToParams } from '@renthome/contracts/search-params';
import type { Locale } from '@renthome/i18n/locales';

export const steps = ['start', 'code', 'email', 'about', 'looking'] as const;
export type Step = (typeof steps)[number];

export const isStep = (value: string | null): value is Step => steps.includes(value as Step);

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
  preferences: PreferencesInput | null,
): string {
  if (next) return next;
  if (user.intent === 'list') return `/${locale}/list`;
  if (!preferences) return `/${locale}/search`;
  const params = searchQueryToParams({
    type: preferences.categories.length === 1 ? preferences.categories[0] : undefined,
    area: preferences.areas.length === 1 ? preferences.areas[0] : undefined,
    max: preferences.maxBudget ?? undefined,
    women: undefined,
    has: [],
    sort: 'fresh',
  });
  const query = params.toString();
  return `/${locale}/search${query ? `?${query}` : ''}`;
}
