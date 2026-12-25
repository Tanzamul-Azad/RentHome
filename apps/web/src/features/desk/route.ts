'use client';

import { useMemo, useSyncExternalStore } from 'react';

/*
 * Where the console stands, kept in the address after "#": "#people/u-1". A reload, the back
 * button and a link to a colleague all open the same thing, and it never reaches a server log.
 */

const subscribe = (listener: () => void) => {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
};

export function useRoute(): string[] {
  const hash = useSyncExternalStore(
    subscribe,
    () => window.location.hash,
    () => '',
  );
  return useMemo(() => hash.slice(1).split('/').filter(Boolean), [hash]);
}

export const address = (...path: string[]) => `#${path.join('/')}`;

export function go(...path: string[]) {
  window.location.hash = address(...path);
  window.scrollTo({ top: 0 });
}
