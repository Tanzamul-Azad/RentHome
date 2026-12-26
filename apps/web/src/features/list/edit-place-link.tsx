'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import type { ListerPlace } from '@findspace/contracts';
import type { Locale } from '@findspace/i18n/locales';
import { editPlace } from './draft';

/** Opens a place already on the account in the list flow, with its answers filled in. */
export function EditPlaceLink({
  place,
  locale,
  className,
  children,
}: {
  place: ListerPlace;
  locale: Locale;
  className: string;
  children: ReactNode;
}) {
  const load = () => editPlace(place);
  return (
    // A middle click opens a new tab, which reads the same draft.
    <Link href={`/${locale}/list/place`} className={className} onClick={load} onAuxClick={load}>
      {children}
    </Link>
  );
}
