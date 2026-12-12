'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import type { Locale } from '@renthome/i18n/locales';
import type { Dictionary } from '@/i18n/dictionary';
import { AccountButton } from './account-button';

export interface HeaderNavText {
  label: string;
  find: string;
  saved: string;
  list: string;
  safety: string;
  help: string;
  signin: string;
  account: Dictionary['nav']['account'];
}

interface HeaderNavProps {
  locale: Locale;
  t: HeaderNavText;
  /** The language switch, rendered by the server inside its own Suspense boundary. */
  languageSwitch: React.ReactNode;
}

function links(locale: Locale, t: HeaderNavText) {
  return [
    { href: `/${locale}/search`, label: t.find },
    { href: `/${locale}/me/saved`, label: t.saved },
    { href: `/${locale}/list`, label: t.list },
    { href: `/${locale}/safety`, label: t.safety },
    { href: `/${locale}/help`, label: t.help },
  ];
}

const isCurrent = (pathname: string | null, href: string) =>
  pathname !== null && (pathname === href || pathname.startsWith(`${href}/`));

/** Main links and the account button on wide screens; below 1024 px the tab bar carries the links. */
export function HeaderNav(props: HeaderNavProps) {
  return <HeaderNavView {...props} pathname={usePathname()} query={useSearchParams().toString()} />;
}

/**
 * The same header without knowing the current page (no link marked current), for prerendering
 * pages whose address is only known at request time.
 */
export function HeaderNavView({
  locale,
  t,
  languageSwitch,
  pathname,
  query = '',
}: HeaderNavProps & { pathname: string | null; query?: string }) {
  return (
    <>
      <nav aria-label={t.label} className="hidden lg:block">
        <ul className="flex items-center gap-1">
          {links(locale, t).map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={isCurrent(pathname, link.href) ? 'page' : undefined}
                className="inline-flex h-11 items-center rounded-full px-3 text-sm text-muted hover:text-ink aria-[current=page]:text-ink aria-[current=page]:underline aria-[current=page]:decoration-navy aria-[current=page]:underline-offset-8"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="ml-auto flex items-center gap-2">
        {languageSwitch}
        <AccountButton
          locale={locale}
          signInLabel={t.signin}
          t={t.account}
          pathname={pathname}
          query={query}
        />
      </div>
    </>
  );
}
