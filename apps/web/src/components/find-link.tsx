'use client';

import Link from 'next/link';
import type { Locale } from '@findspace/i18n/locales';
import { useSession } from '@/features/auth/session';

interface FindLinkProps {
  locale: Locale;
  label: string;
  className: string;
}

/** "Find a place", opening on what a signed-in person told us they look for. */
export function FindLink({ locale, label, className }: FindLinkProps) {
  const search = useSession()?.search;
  return (
    <Link href={`/${locale}/search${search ? `?${search}` : ''}`} className={className}>
      {label}
    </Link>
  );
}
