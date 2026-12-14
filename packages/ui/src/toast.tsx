'use client';

import { lazy, Suspense, useEffect, useSyncExternalStore } from 'react';

/*
 * Toasts without loading the toast library on every page: `toast()` queues the message and asks
 * for the library; `<Toaster>` loads it when the browser is idle (or at the first toast) and then
 * shows whatever was queued. Pages that never toast never pay for it before they are interactive.
 */

type Kind = 'message' | 'success';

/** One button in the toast, such as Undo. It closes the toast. */
export interface ToastAction {
  label: string;
  onClick: () => void;
}

export type Show = (kind: Kind, message: string, action?: ToastAction) => unknown;
type Queued = [Kind, string, ToastAction | undefined];

const loadView = () => import('./toaster-view');
const ToasterView = lazy(loadView);

let queue: Queued[] = [];
let show: Show | null = null;
let wanted = false;
const listeners = new Set<() => void>();

function want() {
  if (wanted) return;
  wanted = true;
  listeners.forEach((listener) => listener());
}

function send(kind: Kind, message: string, action?: ToastAction) {
  if (show) show(kind, message, action);
  else {
    queue.push([kind, message, action]);
    want();
  }
}

/** A short note about something that happened ("You're signed out"). */
export const toast = Object.assign(
  (message: string, action?: ToastAction) => send('message', message, action),
  {
    /** The same, with a tick: something the person asked for is done ("Code sent"). */
    success: (message: string, action?: ToastAction) => send('success', message, action),
  },
);

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Mount once, in the root layout. `regionLabel` names the toast area for screen readers. */
export function Toaster({ regionLabel }: { regionLabel: string }) {
  const load = useSyncExternalStore(
    subscribe,
    () => wanted,
    () => false,
  );

  useEffect(() => {
    const start = () => want();
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(start, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(start, 2000);
    return () => clearTimeout(id);
  }, []);

  if (!load) return null;
  return (
    <Suspense fallback={null}>
      <ToasterView regionLabel={regionLabel} ready={ready} />
    </Suspense>
  );
}

function ready(deliver: Show) {
  show = deliver;
  let waiting = queue;
  queue = [];
  // A beat after the live region appears, so screen readers announce what is added to it.
  const id = setTimeout(() => {
    waiting.forEach(([kind, message, action]) => deliver(kind, message, action));
    waiting = [];
  }, 60);
  return () => {
    clearTimeout(id);
    show = null;
    // Not shown yet: keep them for the next Toaster.
    queue = [...waiting, ...queue];
  };
}
