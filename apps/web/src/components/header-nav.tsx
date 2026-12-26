'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import type { Locale } from '@findspace/i18n/locales';
import { useSession } from '@/features/auth/session';
import type { Dictionary } from '@/i18n/dictionary';
import { AccountButton } from './account-button';

export interface HeaderNavText {
  label: string;
  find: string;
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
  /** The site's own links; the workspaces leave them out. */
  links: boolean;
}

function siteLinks(locale: Locale, t: HeaderNavText) {
  return [
    { href: `/${locale}/search`, label: t.find },
    { href: `/${locale}#pricing`, label: t.pricing },
    { href: `/${locale}/safety`, label: t.safety },
    { href: `/${locale}/help`, label: t.help },
  ];
}

const isCurrent = (pathname: string | null, href: string) =>
  pathname !== null && (pathname === href || pathname.startsWith(`${href}/`));

/**
 * Main links and "List your place" on wide screens (below 1024 px the tab bar carries them, so the
 * header never repeats it), then the language and the account.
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
  links,
  pathname,
  query = '',
}: HeaderNavProps & { pathname: string | null; query?: string }) {
  // "Find a place" opens on what a signed-in person told us they look for.
  const find = `/${locale}/search`;
  const search = useSession()?.search;
  return (
    <>
      {links && (
        <nav aria-label={t.label} className="hidden lg:block">
          <ul className="flex items-center xl:gap-1">
            {siteLinks(locale, t).map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href === find && search ? `${find}?${search}` : link.href}
                  aria-current={isCurrent(pathname, link.href) ? 'page' : undefined}
                  className="inline-flex h-11 items-center rounded-full px-2 text-sm whitespace-nowrap text-muted group-data-over/header:text-canvas/90 hover:bg-subtle hover:text-ink group-data-over/header:hover:bg-canvas/15 group-data-over/header:hover:text-canvas xl:px-3.5 aria-[current=page]:bg-tint-sky aria-[current=page]:font-medium aria-[current=page]:text-navy"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div className="ml-auto flex min-w-0 items-center gap-1 md:gap-2 lg:gap-1 xl:gap-2">
        {languageSwitch}
        {links && (
          <Link
            href={`/${locale}/list`}
            aria-current={isCurrent(pathname, `/${locale}/list`) ? 'page' : undefined}
            className="hidden h-11 items-center rounded-full border border-navy px-3 text-sm font-medium whitespace-nowrap text-navy group-data-over/header:border-canvas/50 group-data-over/header:text-canvas hover:bg-tint-sky group-data-over/header:hover:bg-canvas/15 aria-[current=page]:bg-tint-sky lg:inline-flex xl:px-4"
          >
            {t.list}
          </Link>
        )}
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
