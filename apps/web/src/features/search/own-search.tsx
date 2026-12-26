'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import type { Locale } from '@findspace/i18n/locales';
import { useSession } from '@/features/auth/session';
import type { Dictionary } from '@/i18n/dictionary';

/** What someone answers when they sign up. The rest of an address is order and paging. */
const ANSWERS = ['type', 'area', 'max', 'by'];

const answersIn = (params: URLSearchParams) =>
  ANSWERS.map((key) => (params.get(key) ?? '').split(',').sort().join()).join('&');

/**
 * Ties the results to what a signed-in person told us: says so when their own answers are open, and
 * offers them when no filter is on.
 */
export function OwnSearch({ locale, t }: { locale: Locale; t: Dictionary['search']['own'] }) {
  const open = answersIn(useSearchParams());
  const search = useSession()?.search;
  const own = answersIn(new URLSearchParams(search));
  const nothing = answersIn(new URLSearchParams());
  if (own === nothing || (open !== own && open !== nothing)) return null;
  const here = open === own;
  return (
    <p className="mb-3 flex flex-wrap items-center gap-x-2 rounded-md bg-tint-sky px-4 text-[15px]">
      <span className="py-2.5">{here ? t.here : t.away}</span>
      <Link
        href={here ? `/${locale}/me` : `/${locale}/search?${search}`}
        className="inline-flex min-h-11 items-center font-medium text-navy underline underline-offset-4"
      >
        {here ? t.change : t.open}
      </Link>
    </p>
  );
}
