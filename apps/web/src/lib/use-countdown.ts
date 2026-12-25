'use client';

import { useCallback, useSyncExternalStore } from 'react';

const tick = (onChange: () => void) => {
  const timer = setInterval(onChange, 250);
  return () => clearInterval(timer);
};

/**
 * Whole seconds left until `until` (epoch ms). Returns null until the clock is read in the
 * browser (never during prerender), and 0 when unset or past.
 */
export function useCountdown(until: number | null): number | null {
  const read = useCallback(
    () => (until === null ? 0 : Math.max(0, Math.ceil((until - Date.now()) / 1000))),
    [until],
  );
  // The snapshot is a whole number, so the 250 ms check re-renders only when a second passes.
  return useSyncExternalStore(until === null ? noop : tick, read, () =>
    until === null ? 0 : null,
  );
}

const noop = () => () => {};
