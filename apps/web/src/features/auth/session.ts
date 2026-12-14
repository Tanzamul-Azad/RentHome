'use client';

import { useEffect, useSyncExternalStore } from 'react';
import type { SessionUser } from '@renthome/contracts';
import { fetchSession, signOutRequest } from './session-api';

/*
 * Who is signed in, for the parts of public pages that change with it (header account button,
 * save hearts). `undefined` means "not known yet": render the signed-out look until it is known,
 * so cached public pages stay the same for everyone.
 */

type State = SessionUser | null | undefined;

let state: State;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

function emit(next: State) {
  state = next;
  listeners.forEach((listener) => listener());
}

function load() {
  loading ??= fetchSession()
    .then((session) => emit(session.user))
    .catch(() => emit(null));
  return loading;
}

/** Who is signed in, once known (waits for the first session check). */
export async function sessionKnown(): Promise<SessionUser | null> {
  await load();
  return state ?? null;
}

export function setSessionUser(user: SessionUser | null) {
  loading = Promise.resolve();
  emit(user);
}

export async function signOut() {
  await signOutRequest().catch(() => undefined);
  setSessionUser(null);
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function useSession(): State {
  const user = useSyncExternalStore(
    subscribe,
    () => state,
    () => undefined,
  );
  useEffect(() => {
    void load();
  }, []);
  return user;
}
