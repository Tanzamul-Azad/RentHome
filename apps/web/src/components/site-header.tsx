import Link from 'next/link';
import { Suspense } from 'react';
import type { Locale } from '@renthome/i18n/locales';
import type { Dictionary } from '@/i18n/dictionary';
import { HeaderFrame } from './header-frame';
import { HeaderNav, HeaderNavView } from './header-nav';
import { LanguageLink } from './language-link';
import { Wordmark } from './wordmark';

interface SiteHeaderProps {
  locale: Locale;
  t: Dictionary;
  /** "bar" sits at the top of app pages; "float" is the same header as a glass pill over the landing's hero. */
  variant?: 'bar' | 'float';
  /** Slides away while reading down the page. Off in the workspaces, whose sidebar hangs from it. */
  tucks?: boolean;
  /** Replaces the language link, for a page that must carry unsent form choices across languages. */
  languageSwitch?: React.ReactNode;
}

export const switchClass =
  'inline-flex h-11 items-center rounded-full px-3 text-sm font-medium hover:bg-subtle group-data-over/header:hover:bg-canvas/15';

/**
 * The one header on every page: landing, app pages and both workspaces. It stays in place while pages
 * change under it (it is named for the view transition).
 */
export function SiteHeader({
  locale,
  t,
  variant = 'bar',
  tucks = true,
  languageSwitch,
}: SiteHeaderProps) {
  const float = variant === 'float';
  const language = languageSwitch ?? (
    <LanguageLink
      locale={locale}
      label={t.common.switchLanguage}
      title={t.common.switchLanguageLabel}
      className={switchClass}
    />
  );
  return (
    <HeaderFrame float={float} tucks={tucks}>
      <div
        className={
          float
            ? 'mx-auto flex h-14 w-full max-w-[1280px] items-center gap-6 rounded-full border border-line bg-surface/85 pr-1.5 pl-5 shadow-float backdrop-blur-xl transition-colors duration-300 group-data-over/header:border-canvas/25 group-data-over/header:bg-midnight/55 group-data-over/header:text-canvas motion-reduce:transition-none md:h-16 md:pr-2.5'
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
            <HeaderNavView locale={locale} t={t.nav} pathname={null} languageSwitch={language} />
          }
        >
          <HeaderNav locale={locale} t={t.nav} languageSwitch={language} />
        </Suspense>
      </div>
    </HeaderFrame>
  );
}
