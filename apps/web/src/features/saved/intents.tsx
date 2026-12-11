'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from '@/features/auth/session';
import type { Dictionary } from '@/i18n/dictionary';
import { requestAlertDialog } from './alerts-store';

export const RESULTS_KEY = 'bharaghor.results';

/** Keeps this results page's address for the listing page's "Back to results". */
export function RememberResults({ href }: { href: string }) {
  useEffect(() => {
    sessionStorage.setItem(RESULTS_KEY, href);
  }, [href]);
  return null;
}

/**
 * Finishes what someone started before signing in: `?save=<id>` saves that place, `?alert=1`
 * opens the alert dialog. The parameter is then removed, so Back and reload do not repeat it.
 */
export function SavedIntents({ t }: { t: Dictionary['search']['save'] }) {
  const router = useRouter();
  const user = useSession();

  useEffect(() => {
    if (user === undefined) return;
    const url = new URL(window.location.href);
    const save = url.searchParams.get('save');
    const alert = url.searchParams.get('alert');
    if (!save && !alert) return;
    url.searchParams.delete('save');
    url.searchParams.delete('alert');
    router.replace(`${url.pathname}${url.search}`, { scroll: false });
    if (!user) return;
    if (save) void import('./save-actions').then(({ saveOrRemove }) => saveOrRemove(save, true, t));
    if (alert) requestAlertDialog();
  }, [user, router, t]);

  return null;
}
