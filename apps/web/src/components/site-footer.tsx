import Link from 'next/link';
import type { Locale } from '@renthome/i18n/locales';
import type { Dictionary } from '@/i18n/dictionary';
import { FooterLegal } from './footer-legal';
import { FindLink } from './find-link';
import { LanguageLink } from './language-link';
import { BrandText, Wordmark } from './wordmark';
import styles from './site-footer.module.css';

interface SiteFooterProps {
  locale: Locale;
  t: Dictionary;
}

const linkStyle = 'inline-flex min-h-11 items-center text-[15px] text-muted hover:text-ink';

export function SiteFooter({ locale, t }: SiteFooterProps) {
  const languageProps = {
    locale,
    label: t.common.switchLanguage,
    title: t.common.switchLanguageLabel,
    className: 'inline-flex min-h-11 items-center hover:text-ink',
  };
  const columns = [
    {
      title: t.footer.renters,
      find: true,
      links: [
        { href: `/${locale}/me/saved`, label: t.saved.title },
        { href: `/${locale}/safety`, label: t.nav.safety },
        { href: `/${locale}/help`, label: t.nav.help },
      ],
    },
    {
      title: t.footer.listers,
      links: [
        { href: `/${locale}/list`, label: t.nav.list },
        { href: `/${locale}/host`, label: t.nav.account.host },
        { href: `/${locale}#pricing`, label: t.nav.pricing },
        { href: `/${locale}/help#report`, label: t.footer.report },
      ],
    },
    {
      title: t.footer.company,
      links: [
        { href: `/${locale}/about`, label: t.nav.about },
        { href: `/${locale}/signin`, label: t.nav.signin },
        { href: `/${locale}/terms`, label: t.terms.title },
        { href: `/${locale}/privacy`, label: t.privacy.title },
      ],
    },
  ];

  return (
    <footer className={`mt-16 border-t border-line bg-surface text-ink md:mt-24 ${styles.footer}`}>
      <div className="page-width mx-auto grid grid-cols-2 gap-x-6 gap-y-8 py-10 sm:grid-cols-3 md:gap-10 md:py-14 lg:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
        <div className="col-span-full max-w-sm lg:col-span-1">
          <Link
            href={`/${locale}`}
            className="inline-flex h-11 items-center text-[28px] md:h-12 md:text-[32px]"
          >
            <Wordmark name={t.common.brand} />
          </Link>
          <p className="mt-2 text-[15px] text-muted">{t.footer.tagline}</p>
        </div>
        {columns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <h2 className="text-sm font-medium">
              <BrandText name={t.common.brand} text={column.title} />
            </h2>
            <ul className="mt-2">
              {column.find && (
                <li>
                  <FindLink locale={locale} label={t.nav.find} className={linkStyle} />
                </li>
              )}
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={linkStyle}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      {/* On wide screens the right end is left free for the assistant's button. */}
      <div className="page-width mx-auto flex items-center justify-between gap-6 border-t border-line py-4 text-[13px] text-muted lg:pr-48">
        <p className="flex flex-wrap gap-x-6 gap-y-1">
          <FooterLegal
            t={t}
            linkClass="relative underline underline-offset-4 hover:text-ink max-lg:after:absolute max-lg:after:-inset-x-2 max-lg:after:-inset-y-3.5"
          />
        </p>
        <LanguageLink {...languageProps} />
      </div>
    </footer>
  );
}
