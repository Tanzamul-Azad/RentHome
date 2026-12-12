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
  t: Dictionary['nav']['account'];
  /** The page to return to after signing in (the current page). */
  pathname: string | null;
  query: string;
}

/**
 * Signed out (or not known yet): "Sign in", which brings people back to this page afterwards.
 * Signed in: their initial and first name, opening a small menu.
 */
export function AccountButton({ locale, signInLabel, t, pathname, query }: AccountButtonProps) {
  const user = useSession();

  if (!user) {
    const signIn = `/${locale}/signin`;
    const onSignIn = pathname === signIn;
    const current = pathname && `${pathname}${query ? `?${query}` : ''}`;
    const href =
      onSignIn && current
        ? current
        : current && pathname !== `/${locale}`
          ? `${signIn}?next=${encodeURIComponent(current)}`
          : signIn;
    return (
      <Link
        href={href}
        aria-current={onSignIn ? 'page' : undefined}
        className={`${pill} bg-navy text-canvas hover:bg-ink`}
      >
        {signInLabel}
      </Link>
    );
  }

  // While the menu code arrives, the same button stands in so nothing moves.
  return (
    <Suspense fallback={<AccountChip user={user} t={t} aria-disabled="true" />}>
      <AccountMenu locale={locale} user={user} t={t} />
    </Suspense>
  );
}
