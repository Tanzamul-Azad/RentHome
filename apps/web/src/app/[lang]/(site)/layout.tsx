import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { SkipLink } from '@/components/skip-link';
import { TabBar } from '@/components/tab-bar';
import { SignInPromptHost } from '@/features/saved/sign-in-prompt-host';
import { getDictionary } from '@/i18n/dictionary';

/** Every page except the landing: shared header, footer and phone tab bar that stay in place between routes. */
export default async function SiteLayout({ children }: LayoutProps<'/[lang]'>) {
  const { locale, t } = await getDictionary();
  return (
    <>
      <SkipLink label={t.nav.skip} />
      <SiteHeader locale={locale} t={t} />
      {children}
      <SiteFooter locale={locale} t={t} />
      <TabBar locale={locale} t={t.nav.tabs} />
      <SignInPromptHost locale={locale} t={t.search.prompt} />
    </>
  );
}
