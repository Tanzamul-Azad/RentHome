import Link from 'next/link';
import { Suspense } from 'react';
import type { Locale } from '@renthome/i18n/locales';
import type { Dictionary } from '@/i18n/dictionary';
import { HeaderNav, HeaderNavView } from './header-nav';
import { LanguageLink, LanguageLinkFallback } from './language-link';

interface SiteHeaderProps {
  locale: Locale;
  t: Dictionary;
}

const switchClass =
  'inline-flex h-11 items-center rounded-full border border-line px-4 text-sm font-medium hover:border-line-strong';

/** Stays in place while pages change under it (it is named for the view transition). */
export function SiteHeader({ locale, t }: SiteHeaderProps) {
  const languageProps = {
    locale,
    label: t.common.switchLanguage,
    title: t.common.switchLanguageLabel,
    className: switchClass,
  };
  return (
    <header
      style={{ viewTransitionName: 'site-header' }}
      className="sticky top-0 z-40 border-b border-line bg-canvas/90 backdrop-blur-md"
    >
      <div className="mx-auto flex h-14 w-[min(1440px,100%-32px)] items-center gap-6 md:h-16 md:w-[min(1440px,100%-48px)]">
        <Link
          href={`/${locale}`}
          aria-label={t.common.home}
          className="inline-flex h-11 items-center text-lg font-semibold tracking-[-0.03em]"
        >
          bhara<i className="font-serif text-[1.2em] font-normal text-accent">ghor</i>
        </Link>
        <Suspense
          fallback={
            <HeaderNavView
              locale={locale}
              t={t.nav}
              pathname={null}
              languageSwitch={<LanguageLinkFallback {...languageProps} />}
            />
          }
        >
          <HeaderNav
            locale={locale}
            t={t.nav}
            languageSwitch={
              <Suspense fallback={<LanguageLinkFallback {...languageProps} />}>
                <LanguageLink {...languageProps} />
              </Suspense>
            }
          />
        </Suspense>
      </div>
    </header>
  );
}
