'use client';

import { lazy, Suspense } from 'react';
import Link from 'next/link';
import type { Locale } from '@findspace/i18n/locales';
import { useSession } from '@/features/auth/session';
import type { Dictionary } from '@/i18n/dictionary';
import { pill } from './pill';

const AccountMenu = lazy(() => import('./account-menu'));

interface AccountButtonProps {
  locale: Locale;
  signInLabel: string;
  signUpLabel: string;
  t: Dictionary['nav']['account'];
  /** The page to return to after signing in (the current page). */
  pathname: string | null;
  query: string;
}

/**
 * Signed out (or not known yet): "Sign in" and "Sign up", which bring people back to this page
 * afterwards. Phones show only "Sign in"; that page offers sign-up too.
 * Signed in: their initial and first name, opening a small menu.
 */
export function AccountButton({
  locale,
  signInLabel,
  signUpLabel,
  t,
  pathname,
  query,
}: AccountButtonProps) {
  const user = useSession();

  if (!user) {
    const signIn = `/${locale}/signin`;
    const signUp = `/${locale}/signup`;
    const onAuth = pathname === signIn || pathname === signUp;
    const current = pathname && `${pathname}${query ? `?${query}` : ''}`;
    const href = (page: string) =>
      pathname === page && current
        ? current
        : current && !onAuth && pathname !== `/${locale}`
          ? `${page}?next=${encodeURIComponent(current)}`
          : page;
    return (
      <>
        <Link
          href={href(signIn)}
          aria-current={pathname === signIn ? 'page' : undefined}
          className={`${pill} bg-navy text-canvas hover:bg-ink group-data-over/header:max-md:bg-canvas group-data-over/header:max-md:text-ink md:bg-transparent md:px-3 md:text-ink md:hover:bg-subtle md:group-data-over/header:text-canvas md:group-data-over/header:hover:bg-canvas/15 lg:px-3`}
        >
          {signInLabel}
        </Link>
        <Link
          href={href(signUp)}
          aria-current={pathname === signUp ? 'page' : undefined}
          className={`${pill} bg-navy text-canvas group-data-over/header:bg-canvas group-data-over/header:text-ink hover:bg-ink group-data-over/header:hover:bg-tint-sky max-md:hidden`}
        >
          {signUpLabel}
        </Link>
      </>
    );
  }

  // While the menu code arrives, a stand-in of the same size holds its place, so nothing moves and
  // signed-out visitors never download the chip.
  return (
    <Suspense
      fallback={
        <span
          aria-hidden="true"
          className={`${pill} min-w-0 gap-2 border border-line-strong bg-surface pl-1.5 text-ink lg:pl-1.5`}
        >
          <span className="size-8 shrink-0 rounded-full bg-subtle" />
          <span className="max-w-28 truncate max-[380px]:sr-only">{user.firstName ?? t.open}</span>
          <span className="size-4" />
        </span>
      }
    >
      <AccountMenu locale={locale} user={user} t={t} />
    </Suspense>
  );
}
