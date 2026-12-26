import { notFound } from 'next/navigation';
import { lang } from 'next/root-params';
import { isLocale, type Locale } from '@findspace/i18n/locales';
import type en from '@findspace/i18n/messages/en';
import type landingEn from '@findspace/i18n/messages/landing.en';
import type siteEn from '@findspace/i18n/messages/site.en';

/** Search strings (`en.json`) plus every other page (`site.en.json`), typed from English. */
export type Dictionary = typeof en & typeof siteEn;

/** The landing page also needs its own strings, loaded only there. */
export type LandingDictionary = Dictionary & typeof landingEn;

const dictionaries: Record<Locale, () => Promise<Dictionary>> = {
  bn: () =>
    Promise.all([
      import('@findspace/i18n/messages/bn'),
      import('@findspace/i18n/messages/site.bn'),
    ]).then(([core, site]) => ({ ...core.default, ...site.default })),
  en: () =>
    Promise.all([
      import('@findspace/i18n/messages/en'),
      import('@findspace/i18n/messages/site.en'),
    ]).then(([core, site]) => ({ ...core.default, ...site.default })),
};

/** The current route's locale, from the `[lang]` root segment. */
export async function getLocale(): Promise<Locale> {
  const value = await lang();
  if (!isLocale(value)) notFound();
  return value;
}

/** The strings of a given language, for something shown in both at once (the To-Let board). */
export const dictionaryFor = (locale: Locale): Promise<Dictionary> => dictionaries[locale]();

export async function getDictionary(): Promise<{ locale: Locale; t: Dictionary }> {
  const locale = await getLocale();
  return { locale, t: await dictionaries[locale]() };
}

const landingStrings: Record<Locale, () => Promise<typeof landingEn>> = {
  bn: () => import('@findspace/i18n/messages/landing.bn').then((module) => module.default),
  en: () => import('@findspace/i18n/messages/landing.en').then((module) => module.default),
};

export async function getLandingDictionary(): Promise<{ locale: Locale; t: LandingDictionary }> {
  const locale = await getLocale();
  const [t, landing] = await Promise.all([dictionaries[locale](), landingStrings[locale]()]);
  return { locale, t: { ...t, ...landing } };
}
