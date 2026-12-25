'use client';

import { useSyncExternalStore } from 'react';

/*
 * "Sign in to save / get alerts": opened by any save or alert button, shown by one host per page.
 * `intent` is added to the return address, so the page finishes the action after sign-in.
 */

export type PromptReason = 'save' | 'alert';

export interface PromptRequest {
  reason: PromptReason;
  intent: Record<string, string>;
  /** Where the action is finished, when that is not the page people are on. */
  at?: string | undefined;
  /** The button that asked, focused again when the prompt closes. */
  opener: HTMLElement | null;
}

let current: PromptRequest | null = null;
const listeners = new Set<() => void>();

const set = (next: PromptRequest | null) => {
  current = next;
  listeners.forEach((listener) => listener());
};

export const openSignInPrompt = (request: Omit<PromptRequest, 'opener'>) =>
  set({
    ...request,
    opener: document.activeElement instanceof HTMLElement ? document.activeElement : null,
  });
export const closeSignInPrompt = () => set(null);

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function usePromptRequest(): PromptRequest | null {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );
}

/** The sign-in page, returning here (or to `at`) with the intent added. */
export function signInHref(locale: string, intent: Record<string, string>, at?: string): string {
  const here = new URL(at ?? window.location.href, window.location.origin);
  for (const [key, value] of Object.entries(intent)) here.searchParams.set(key, value);
  const next = `${here.pathname}${here.search}`;
  return `/${locale}/signin?next=${encodeURIComponent(next)}`;
}
