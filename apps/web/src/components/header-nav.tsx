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
  pricing: string;
  list: string;
  safety: string;
  help: string;
  signin: string;
  signup: string;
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
    { href: `/${locale}#pricing`, label: t.pricing },
    { href: `/${locale}/safety`, label: t.safety },
    { href: `/${locale}/help`, label: t.help },
  ];
}

const isCurrent = (pathname: string | null, href: string) =>
  pathname !== null && (pathname === href || pathname.startsWith(`${href}/`));

/**
 * Main links on wide screens (below 1024 px the tab bar carries them), then the same three actions on
 * every page: language, "List your place" and the account.
 */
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
                className="inline-flex h-11 items-center rounded-full px-2.5 text-sm whitespace-nowrap text-muted group-data-over/header:text-canvas/90 hover:bg-subtle hover:text-ink group-data-over/header:hover:bg-canvas/15 group-data-over/header:hover:text-canvas xl:px-3.5 aria-[current=page]:bg-tint-sky aria-[current=page]:font-medium aria-[current=page]:text-navy"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="ml-auto flex items-center gap-1 md:gap-2">
        {languageSwitch}
        <Link
          href={`/${locale}/list`}
          aria-current={isCurrent(pathname, `/${locale}/list`) ? 'page' : undefined}
          className="hidden h-11 items-center rounded-full border border-navy px-4 text-sm font-medium whitespace-nowrap text-navy group-data-over/header:border-canvas/50 group-data-over/header:text-canvas hover:bg-tint-sky group-data-over/header:hover:bg-canvas/15 aria-[current=page]:bg-tint-sky md:inline-flex lg:hidden xl:inline-flex"
        >
          {t.list}
        </Link>
        <AccountButton
          locale={locale}
          signInLabel={t.signin}
          signUpLabel={t.signup}
          t={t.account}
          pathname={pathname}
          query={query}
        />
      </div>
    </>
  );
}
