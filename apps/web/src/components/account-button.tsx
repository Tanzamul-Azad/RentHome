'use client';

import { lazy, Suspense } from 'react';
import Link from 'next/link';
import type { Locale } from '@renthome/i18n/locales';
import { useSession } from '@/features/auth/session';
import type { Dictionary } from '@/i18n/dictionary';
import { AccountChip, pill } from './account-chip';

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
          className={`${pill} bg-navy text-canvas hover:bg-ink md:bg-transparent md:px-3 md:text-ink md:hover:bg-subtle lg:px-3`}
        >
          {signInLabel}
        </Link>
        <Link
          href={href(signUp)}
          aria-current={pathname === signUp ? 'page' : undefined}
          className="hidden h-11 items-center rounded-full bg-navy px-4 text-sm font-medium whitespace-nowrap text-canvas hover:bg-ink md:inline-flex lg:px-5"
        >
          {signUpLabel}
        </Link>
      </>
    );
  }

  // While the menu code arrives, the same button stands in so nothing moves.
  return (
    <Suspense fallback={<AccountChip user={user} t={t} aria-disabled="true" />}>
      <AccountMenu locale={locale} user={user} t={t} />
    </Suspense>
  );
}
