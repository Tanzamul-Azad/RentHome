'use client';

import { useEffect } from 'react';
import { useSession } from '@/features/auth/session';
import { userResource, useUserResource } from '@/features/saved/user-resource';
import { api, type Schema } from '@/lib/api';

/*
 * How many conversations wait to be read, for the dot on the account button. Every signed-in page
 * loads this file, so it checks the answer by hand instead of loading Zod.
 */
const Count: Schema<number> = {
  safeParse(value) {
    const count = (value as { conversations?: unknown } | null)?.conversations;
    return typeof count === 'number' ? { success: true, data: count } : { success: false };
  },
};

const fetchUnread = () => api('/v1/me/messages/unread', { schema: Count, fresh: true });
const unread = userResource(fetchUnread, 0);

/** Often enough to notice an answer, rare enough to cost nothing. */
const EVERY = 60_000;

export function refreshUnread() {
  void fetchUnread().then(
    (count) => unread.update(() => count),
    () => undefined,
  );
}

export function useUnread(): number {
  const user = useSession();
  const { data } = useUserResource(unread, user === undefined ? undefined : (user?.id ?? null));
  const signedIn = Boolean(user);
  useEffect(() => {
    if (!signedIn) return;
    const look = () => document.visibilityState === 'visible' && refreshUnread();
    const timer = setInterval(look, EVERY);
    document.addEventListener('visibilitychange', look);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', look);
    };
  }, [signedIn]);
  return data;
}
