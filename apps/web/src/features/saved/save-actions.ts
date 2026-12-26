'use client';

import { toast } from '@findspace/ui/toast';
import { setSessionUser } from '@/features/auth/session';
import type { Dictionary } from '@/i18n/dictionary';
import { ApiError, newIdempotencyKey } from '@/lib/api';
import { deleteSaved, putSaved } from './me-api';
import { savedPlaces } from './saved-store';
import { openSignInPrompt } from './sign-in-prompt';

/* Loaded on demand (it brings the API client and Zod); hearts preload it once someone is signed in. */

const busy = new Set<string>();

/**
 * Saves or removes one place. The heart changes at once; if the server says no, it changes back
 * and the error is thrown for the caller to report. A second tap while one is in flight is ignored.
 */
export async function setSaved(id: string, on: boolean): Promise<boolean> {
  const owner = savedPlaces.get().owner;
  const action = JSON.stringify([owner, id]);
  if (busy.has(action)) return false;
  busy.add(action);
  const apply = (value: boolean) =>
    savedPlaces.update((ids) => {
      // The saved endpoint returns newest first, including after Undo.
      if (value) return new Set([id, ...ids]);
      const next = new Set(ids);
      next.delete(id);
      return next;
    });
  apply(on);
  try {
    const key = newIdempotencyKey();
    await (on ? putSaved(id, key) : deleteSaved(id, key));
    return true;
  } catch (error) {
    if (savedPlaces.get().owner === owner) apply(!on);
    throw error;
  } finally {
    busy.delete(action);
  }
}

/** Saves or removes, then says so; removing offers Undo. Used by the heart and after sign-in. */
export async function saveOrRemove(id: string, on: boolean, t: Dictionary['search']['save']) {
  const owner = savedPlaces.get().owner;
  const current = () => savedPlaces.get().owner === owner;
  try {
    const changed = await setSaved(id, on);
    if (!changed || !current()) return;
    if (on) toast.success(t.saved);
    else
      toast(t.removed, {
        label: t.undo,
        onClick: () => {
          if (current()) void saveOrRemove(id, true, t);
        },
      });
  } catch (error) {
    if (!current()) return;
    if (error instanceof ApiError && error.status === 401) {
      // The session ended: sign in again, then finish saving.
      setSessionUser(null);
      if (on) openSignInPrompt({ reason: 'save', intent: { save: id } });
      return;
    }
    toast(on ? t.failed : t.removeFailed);
  }
}
