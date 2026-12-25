import type { Locale } from './locales';

/** bn uses Bangla digits; both locales use lakh grouping (1,20,000). */
const numberLocale: Record<Locale, string> = { bn: 'bn-BD', en: 'en-IN' };
const timeZone = 'Asia/Dhaka';

export function formatNumber(value: number, locale: Locale): string {
  return new Intl.NumberFormat(numberLocale[locale], { maximumFractionDigits: 0 }).format(value);
}

/** "6.2" / "৬.২": one decimal under 10, whole numbers above. */
export function formatKm(value: number, locale: Locale): string {
  return new Intl.NumberFormat(numberLocale[locale], {
    maximumFractionDigits: value < 10 ? 1 : 0,
  }).format(value);
}

/** A year without grouping: "2026" / "২০২৬". */
export function formatYear(value: number, locale: Locale): string {
  return new Intl.NumberFormat(numberLocale[locale], { useGrouping: false }).format(value);
}

export function formatTaka(value: number, locale: Locale): string {
  return `৳${formatNumber(value, locale)}`;
}

/** "6 hours ago" / "৬ ঘণ্টা আগে". Minutes under an hour, hours under two days, then days. */
export function formatAgo(from: Date, now: Date, locale: Locale): string {
  const minutes = Math.max(0, Math.round((now.getTime() - from.getTime()) / 60_000));
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  if (minutes < 60) return rtf.format(-Math.max(1, minutes), 'minute');
  const hours = Math.round(minutes / 60);
  if (hours < 48) return rtf.format(-hours, 'hour');
  return rtf.format(-Math.round(hours / 24), 'day');
}

/** "7 Dec" / "৭ ডিসে". */
export function formatShortDate(date: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(numberLocale[locale], {
    day: 'numeric',
    month: 'short',
    timeZone,
  }).format(date);
}

/** The day of the week in Dhaka: "Sat" / "শনি". */
export function formatWeekday(date: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(numberLocale[locale], { weekday: 'short', timeZone }).format(date);
}

/** The everyday Bangla word where ICU gives a formal one ("রাত্রি" reads as literary). */
const bnDayPeriod: Record<string, string> = { রাত্রি: 'রাত' };

/** "10:30 pm" / "রাত ১০:৩০": Bangla names the part of the day before the time, never "PM". */
function formatTime(date: Date | number, locale: Locale, zone: string): string {
  if (locale === 'en') {
    return new Intl.DateTimeFormat(numberLocale.en, {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: zone,
    }).format(date);
  }
  const parts = new Intl.DateTimeFormat(numberLocale.bn, {
    hour: 'numeric',
    minute: '2-digit',
    hourCycle: 'h12',
    dayPeriod: 'short',
    timeZone: zone,
  }).formatToParts(date);
  const period = parts.find((part) => part.type === 'dayPeriod')?.value;
  const time = parts
    .filter((part) => part.type !== 'dayPeriod')
    .map((part) => part.value)
    .join('')
    .trim();
  return period ? `${bnDayPeriod[period] ?? period} ${time}` : time;
}

/** A wall-clock time from "HH:MM": "10:30 pm" / "রাত ১০:৩০". Not tied to a date or time zone. */
export function formatClock(hhmm: string, locale: Locale): string {
  const [hours = 0, minutes = 0] = hhmm.split(':').map(Number);
  return formatTime(Date.UTC(2000, 0, 1, hours, minutes), locale, 'UTC');
}

/** The time of `date` in Dhaka: "11:49 pm" / "রাত ১১:৪৯". */
export function formatDhakaTime(date: Date, locale: Locale): string {
  return formatTime(date, locale, timeZone);
}

/** A calendar date from "YYYY-MM-DD", read as a Dhaka date. */
export function formatDay(isoDate: string, locale: Locale): string {
  return formatShortDate(new Date(`${isoDate}T12:00:00+06:00`), locale);
}

/** A month from "YYYY-MM", read as a Dhaka date: "Nov 2026" / "নভে ২০২৬". */
export function formatMonth(isoMonth: string, locale: Locale): string {
  return new Intl.DateTimeFormat(numberLocale[locale], {
    month: 'short',
    year: 'numeric',
    timeZone,
  }).format(new Date(`${isoMonth}-15T12:00:00+06:00`));
}

/** A countdown, minutes and two-digit seconds: "1:05" / "১:০৫". */
export function formatDuration(totalSeconds: number, locale: Locale): string {
  const seconds = Math.max(0, Math.ceil(totalSeconds));
  const two = new Intl.NumberFormat(numberLocale[locale], {
    minimumIntegerDigits: 2,
    useGrouping: false,
  });
  return `${formatNumber(Math.floor(seconds / 60), locale)}:${two.format(seconds % 60)}`;
}

/** Bangla digits to Latin ("০১৭" to "017"), for reading numbers people type. */
export function toLatinDigits(text: string): string {
  return text.replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - 0x09e6));
}

/** Latin digits in a string shown in the page's language ("017" stays "017" in en, "০১৭" in bn). */
export function localDigits(text: string, locale: Locale): string {
  return locale === 'bn'
    ? text.replace(/[0-9]/g, (digit) => String.fromCharCode(0x09e6 + Number(digit)))
    : text;
}

/** Fills {name} placeholders in a message. */
/** "A, B and C" in the page's language. */
export function listFormat(locale: Locale): Intl.ListFormat {
  return new Intl.ListFormat(locale, { type: 'conjunction' });
}

export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = values[key];
    return value === undefined ? match : String(value);
  });
}
