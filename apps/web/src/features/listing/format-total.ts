import { fill, formatTaka } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';

/** Both the monthly total and the first month included in move-in can be lower bounds. */
export function formatTotal(value: number, partial: boolean, locale: Locale, from: string) {
  const amount = formatTaka(value, locale);
  return partial ? fill(from, { amount }) : amount;
}
