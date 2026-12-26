import type { Metadata } from 'next';
import { LandingPage } from '@/features/landing/landing-page';
import { locales } from '@findspace/i18n/locales';
import { SiteHeader, switchClass } from '@/components/site-header';
import { SkipLink } from '@/components/skip-link';
import { TabBar } from '@/components/tab-bar';
import { Assistant } from '@/features/assistant/assistant';
import { SignInPromptHost } from '@/features/saved/sign-in-prompt-host';
import { getLandingDictionary } from '@/i18n/dictionary';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getLandingDictionary();
  return {
    title: { absolute: t.landing.metaTitle },
    description: t.landing.metaDescription,
    alternates: { languages: { bn: '/bn', en: '/en' } },
  };
}

export default async function Landing({ searchParams }: PageProps<'/[lang]'>) {
  const { locale, t } = await getLandingDictionary();
  const other = locales.find((code) => code !== locale) ?? locale;
  return (
    <>
      <SkipLink label={t.nav.skip} />
      <SiteHeader
        locale={locale}
        t={t}
        variant="float"
        languageSwitch={
          // Submits the hero search to the other language, so its unsent choices carry over.
          <button
            type="submit"
            form={`search-${locale}`}
            formAction={`/${other}`}
            lang={other}
            title={t.common.switchLanguageLabel}
            className={switchClass}
          >
            {t.common.switchLanguage}
          </button>
        }
      />
      <LandingPage locale={locale} t={t} searchParams={searchParams} />
      <TabBar locale={locale} t={t.nav.tabs} news={t.common.ask.news} />
      <Assistant locale={locale} t={t.common.ask} late />
      <SignInPromptHost locale={locale} t={t.search.prompt} />
    </>
  );
}
