import Link from 'next/link';
import { Suspense } from 'react';
import type { Locale } from '@renthome/i18n/locales';
import type { Dictionary } from '@/i18n/dictionary';
import { HeaderNav, HeaderNavView } from './header-nav';
import { LanguageLink, LanguageLinkFallback } from './language-link';
import { Wordmark } from './wordmark';

interface SiteHeaderProps {
  locale: Locale;
  t: Dictionary;
  /** "bar" sits at the top of app pages; "float" is the same header as a glass pill over the landing's hero. */
  variant?: 'bar' | 'float';
  /** Replaces the language link, for a page that must carry unsent form choices across languages. */
  languageSwitch?: React.ReactNode;
}

export const switchClass =
  'inline-flex h-11 items-center rounded-full border border-line bg-surface px-4 text-sm font-medium hover:border-line-strong';

/**
 * The one header on every page: landing, app pages and both workspaces. It stays in place while pages
 * change under it (it is named for the view transition).
 */
export function SiteHeader({ locale, t, variant = 'bar', languageSwitch }: SiteHeaderProps) {
  const float = variant === 'float';
  const languageProps = {
    locale,
    label: t.common.switchLanguage,
    title: t.common.switchLanguageLabel,
    className: switchClass,
  };
  return (
    <header
      style={{ viewTransitionName: 'site-header' }}
      className={
        float
          ? 'fixed inset-x-0 top-3 z-50 px-3 md:top-5 md:px-6'
          : 'sticky top-0 z-40 border-b border-line bg-canvas/90 backdrop-blur-md'
      }
    >
      <div
        className={
          float
            ? 'mx-auto flex h-14 w-full max-w-[1280px] items-center gap-6 rounded-full border border-surface/70 bg-surface/80 pr-1.5 pl-5 shadow-float backdrop-blur-xl md:h-16 md:pr-2.5'
            : 'mx-auto flex h-14 w-[min(1440px,100%-32px)] items-center gap-6 md:h-16 md:w-[min(1440px,100%-48px)]'
        }
      >
        <Link
          href={`/${locale}`}
          aria-label={t.common.home}
          className="inline-flex h-11 items-center text-lg font-semibold tracking-[-0.03em]"
        >
          <Wordmark />
        </Link>
        <Suspense
          fallback={
            <HeaderNavView
              locale={locale}
              t={t.nav}
              pathname={null}
              languageSwitch={languageSwitch ?? <LanguageLinkFallback {...languageProps} />}
            />
          }
        >
          <HeaderNav
            locale={locale}
            t={t.nav}
            languageSwitch={
              languageSwitch ?? (
                <Suspense fallback={<LanguageLinkFallback {...languageProps} />}>
                  <LanguageLink {...languageProps} />
                </Suspense>
              )
            }
          />
        </Suspense>
      </div>
    </header>
  );
}
