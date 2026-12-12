import type { Metadata } from 'next';
import { LandingPage } from '@/features/landing/landing-page';
import { TabBarView } from '@/components/tab-bar';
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
  return (
    <>
      <LandingPage locale={locale} t={t} searchParams={searchParams} />
      <TabBarView locale={locale} t={t.nav.tabs} pathname={`/${locale}`} />
    </>
  );
}
