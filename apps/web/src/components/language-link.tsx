'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import type { Locale } from '@findspace/i18n/locales';

interface LanguageLinkProps {
  locale: Locale;
  label: string;
  title: string;
  className?: string;
}

const otherThan = (locale: Locale): Locale => (locale === 'bn' ? 'en' : 'bn');

/**
 * The same page, with the same filters, in the other language. Prerendered HTML has as much of the
 * address as is known by then, so a tap before the scripts arrive still stays on the page.
 */
export function LanguageLink(props: LanguageLinkProps) {
  return (
    <Suspense fallback={<To {...props} address="" />}>
      <SamePage {...props} />
    </Suspense>
  );
}

function SamePage(props: LanguageLinkProps) {
  const path = usePathname().replace(/^\/(bn|en)(?=\/|$)/, '');
  return (
    <Suspense fallback={<To {...props} address={path} />}>
      <SameSearch {...props} path={path} />
    </Suspense>
  );
}

function SameSearch({ path, ...props }: LanguageLinkProps & { path: string }) {
  const params = new URLSearchParams(useSearchParams().toString());
  const next = params.get('next');
  if (path === '/signin' && next?.startsWith(`/${props.locale}/`)) {
    // Sign-in only accepts a return address in its own language.
    params.set('next', `/${otherThan(props.locale)}${next.slice(props.locale.length + 1)}`);
  }
  const query = params.toString();
  return <To {...props} address={query ? `${path}?${query}` : path} />;
}

/** `address` is everything after the language. */
function To({ locale, label, title, className, address }: LanguageLinkProps & { address: string }) {
  const other = otherThan(locale);
  return (
    <Link
      href={`/${other}${address}`}
      hrefLang={other}
      lang={other}
      title={title}
      className={className}
    >
      {label}
    </Link>
  );
}
