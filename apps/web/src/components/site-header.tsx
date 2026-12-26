import Link from 'next/link';
import { Suspense } from 'react';
import type { Locale } from '@findspace/i18n/locales';
import type { Dictionary } from '@/i18n/dictionary';
import { HeaderFrame } from './header-frame';
import { HeaderNav, HeaderNavView } from './header-nav';
import { LanguageLink } from './language-link';
import { Wordmark } from './wordmark';
import styles from './wordmark.module.css';

interface SiteHeaderProps {
  locale: Locale;
  t: Dictionary;
  /**
   * "bar" sits at the top of app pages; "float" is the same header as a glass pill over the landing's
   * hero; "desk" is the workspaces' navy bar, without the site's own links: people are at work there.
   */
  variant?: 'bar' | 'float' | 'desk';
  /** Replaces the language link, for a page that must carry unsent form choices across languages. */
  languageSwitch?: React.ReactNode;
}

export const switchClass =
  'inline-flex h-11 items-center rounded-full px-2 min-[360px]:px-3 text-sm font-medium hover:bg-subtle group-data-over/header:hover:bg-canvas/15';

/**
 * The one header on every page: landing, app pages and both workspaces. It stays at the top while
 * people scroll, and in place while pages change under it (it is named for the view transition).
 */
export function SiteHeader({ locale, t, variant = 'bar', languageSwitch }: SiteHeaderProps) {
  const float = variant === 'float';
  const language = languageSwitch ?? (
    <LanguageLink
      locale={locale}
      label={t.common.switchLanguage}
      title={t.common.switchLanguageLabel}
      className={switchClass}
    />
  );
  const nav = { locale, t: t.nav, languageSwitch: language, links: variant !== 'desk' };
  return (
    <HeaderFrame float={float} desk={variant === 'desk'}>
      <div
        className={
          float
            ? `${styles.glass} mx-auto flex h-14 w-full max-w-[1280px] items-center gap-1.5 min-[390px]:gap-3 md:gap-4 xl:gap-6 rounded-full border border-line bg-surface/95 pr-1.5 pl-3 md:pl-5 shadow-float backdrop-blur-lg transition-colors duration-300 group-data-over/header:border-canvas/25 group-data-over/header:bg-midnight/82 group-data-over/header:text-canvas motion-reduce:transition-none md:h-16 md:pr-2.5`
            : 'page-width mx-auto flex h-14 items-center gap-4 md:h-16 xl:gap-6'
        }
      >
        <Link
          href={`/${locale}`}
          aria-label={t.common.home}
          className={`${styles.home} inline-flex h-11 shrink-0 items-center text-[21px] min-[360px]:text-[23px] min-[390px]:text-[24px] md:h-12 md:text-[27px]`}
        >
          <Wordmark name={t.common.brand} />
        </Link>
        <Suspense fallback={<HeaderNavView {...nav} pathname={null} />}>
          <HeaderNav {...nav} />
        </Suspense>
      </div>
    </HeaderFrame>
  );
}
