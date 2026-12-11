export const locales = ['bn', 'en'] as const;

export type Locale = (typeof locales)[number];

/** English opens by default; Bangla is one tap away on every page (ADR 0006). */
export const defaultLocale: Locale = 'en';

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}
