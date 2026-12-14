'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import type { Locale } from '@renthome/i18n/locales';

interface LanguageLinkProps {
  locale: Locale;
  label: string;
  title: string;
  className?: string;
}

/** The same page, with the same filters, in the other language. */
export function LanguageLink({ locale, label, title, className }: LanguageLinkProps) {
  const other: Locale = locale === 'bn' ? 'en' : 'bn';
  const rest = usePathname().replace(/^\/(bn|en)(?=\/|$)/, '');
  const params = new URLSearchParams(useSearchParams().toString());
  const next = params.get('next');
  if (rest === '/signin' && next?.startsWith(`/${locale}/`)) {
    // Sign-in only accepts a return address in its own language.
    params.set('next', `/${other}${next.slice(locale.length + 1)}`);
  }
  const query = params.toString();
  return (
    <Link
      href={`/${other}${rest}${query ? `?${query}` : ''}`}
      hrefLang={other}
      lang={other}
      title={title}
      className={className}
    >
      {label}
    </Link>
  );
}

/** Rendered while the current address is not known yet (prerendering): links to the other home page. */
export function LanguageLinkFallback({ locale, label, title, className }: LanguageLinkProps) {
  const other: Locale = locale === 'bn' ? 'en' : 'bn';
  return (
    <Link href={`/${other}`} hrefLang={other} lang={other} title={title} className={className}>
      {label}
    </Link>
  );
}
