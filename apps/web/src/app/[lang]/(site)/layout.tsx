import { Suspense } from 'react';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { TabBar, TabBarView } from '@/components/tab-bar';
import { SignInPromptHost } from '@/features/saved/sign-in-prompt-host';
import { getDictionary } from '@/i18n/dictionary';

/** Every page except the landing: shared header, footer and phone tab bar that stay in place between routes. */
export default async function SiteLayout({ children }: LayoutProps<'/[lang]'>) {
  const { locale, t } = await getDictionary();
  return (
    <>
      <a
        href="#main"
        className="sr-only rounded-full bg-ink px-4 py-2 text-sm text-canvas focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
      >
        {t.nav.skip}
      </a>
      <SiteHeader locale={locale} t={t} />
      {children}
      <SiteFooter locale={locale} t={t} />
      <Suspense fallback={<TabBarView locale={locale} t={t.nav.tabs} pathname={null} />}>
        <TabBar locale={locale} t={t.nav.tabs} />
      </Suspense>
      <SignInPromptHost locale={locale} t={t.search.prompt} />
    </>
  );
}
