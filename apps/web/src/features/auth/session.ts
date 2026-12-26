'use client';

import { useEffect, useSyncExternalStore } from 'react';
import type { SessionUser } from '@findspace/contracts';
import { clearLocalDrafts } from '../list/draft';
import { clearAssistant } from '../assistant/store';
import { fetchSession, signOutRequest } from './session-api';

/*
 * Who is signed in, for the parts of public pages that change with it (header account button,
 * save hearts). `undefined` means "not known yet": render the signed-out look until it is known,
 * so cached public pages stay the same for everyone.
 */

type State = SessionUser | null | undefined;

let state: State;
let epoch = 0;
const channel =
  typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined'
    ? new BroadcastChannel('findspace-account')
    : null;
if (channel)
  channel.onmessage = (event) => {
    if (event.data === 'signed-out') clearLocalDrafts();
    epoch++;
    clearAssistant();
    loading = null;
    emit(undefined);
    void load();
  };
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

function emit(next: State) {
  if (next !== undefined) {
    let before = state?.id;
    try {
      before ??= sessionStorage.getItem('assistant-owner') ?? undefined;
      if (next) sessionStorage.setItem('assistant-owner', next.id);
      else sessionStorage.removeItem('assistant-owner');
    } catch {
      /* storage blocked */
    }
    if (before && before !== next?.id) clearAssistant();
    if (before && before !== next?.id && (next || state?.id)) clearLocalDrafts();
  }
  state = next;
  listeners.forEach((listener) => listener());
}

function load() {
  const mine = epoch;
  loading ??= fetchSession()
    .then((session) => {
      if (mine === epoch) emit(session.user);
    })
    .catch(() => {
      if (mine === epoch) {
        loading = null;
        if (state === undefined) emit(null);
      }
    });
  return loading;
}

/** Who is signed in, once known (waits for the first session check). */
export async function sessionKnown(): Promise<SessionUser | null> {
  await load();
  return state ?? null;
}

export function setSessionUser(user: SessionUser | null) {
  epoch++;
  if (!user) {
    clearAssistant();
    if (!state?.id) clearLocalDrafts();
  }
  if (state?.id !== user?.id || !user) channel?.postMessage(user ? 'changed' : 'signed-out');
  loading = Promise.resolve();
  emit(user);
}

export async function signOut() {
  try {
    await signOutRequest();
  } catch {
    const session = await fetchSession().catch(() => undefined);
    if (!session || session.user !== null) return false;
  }
  setSessionUser(null);
  return true;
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
