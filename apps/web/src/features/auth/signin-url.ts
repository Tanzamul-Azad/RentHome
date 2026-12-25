'use client';

import { useSyncExternalStore } from 'react';

/*
 * The sign-in steps live in the address (?step=…&next=…) so Back, Forward and reload work, but
 * they are read in the browser: the page itself is static, its HTML is the real first step, and
 * nothing typed before the scripts run is thrown away.
 */

const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener('popstate', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('popstate', listener);
  };
};

/** The page's query string; null while prerendering and hydrating (render the first step then). */
export function useSignInQuery(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => null,
  );
}

/** Moves between steps with no server round trip. Next's router follows native history calls. */
export function moveTo(href: string, mode: 'push' | 'replace') {
  window.history[mode === 'push' ? 'pushState' : 'replaceState'](null, '', href);
  listeners.forEach((listener) => listener());
}
