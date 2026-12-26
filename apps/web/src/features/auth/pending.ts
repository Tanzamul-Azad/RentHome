'use client';

import { useSyncExternalStore } from 'react';
import type { OtpChannel } from '@findspace/contracts';

/** Where the code went. Kept in session storage, never in the URL (numbers stay out of logs). */
export interface Pending {
  channel: OtpChannel;
  to: string;
  /** Epoch ms when another code may be sent. */
  resendAt: number;
}

const KEY = 'findspace.signin.pending';

const listeners = new Set<() => void>();
let loaded = false;
let current: Pending | null = null;

function load(): Pending | null {
  if (!loaded) {
    loaded = true;
    try {
      const raw = sessionStorage.getItem(KEY);
      current = raw ? (JSON.parse(raw) as Pending) : null;
    } catch {
      current = null;
    }
  }
  return current;
}

export function writePending(pending: Pending | null) {
  loaded = true;
  current = pending;
  try {
    if (pending) sessionStorage.setItem(KEY, JSON.stringify(pending));
    else sessionStorage.removeItem(KEY);
  } catch {
    // Storage blocked: the code step still works for this page view.
  }
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Where the last code went; undefined until read in the browser (never during prerender). */
export function usePending(): Pending | null | undefined {
  return useSyncExternalStore(subscribe, load, () => undefined);
}
