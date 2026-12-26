import { fill, formatClock } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';

/* When a lister likes to be called. Stored as "HH:MM-HH:MM", so each language can show it its way. */

const HOURS = /^(\d{2}:\d{2})-(\d{2}:\d{2})$/;

/** Both times, or nothing: half a range says nothing useful. */
export const callHours = (from: string, to: string) => (from && to ? `${from}-${to}` : '');

/** "6:00 pm to 9:00 pm" through `template` ("{from} to {to}"); null when none was given. */
export function formatCallHours(hours: string, locale: Locale, template: string): string | null {
  const [, from, to] = HOURS.exec(hours) ?? [];
  if (!from || !to) return hours || null;
  return fill(template, { from: formatClock(from, locale), to: formatClock(to, locale) });
}
