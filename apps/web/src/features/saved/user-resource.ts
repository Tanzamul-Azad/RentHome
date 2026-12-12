'use client';

import { useEffect, useSyncExternalStore } from 'react';

/*
 * Data that belongs to the signed-in person (saved places, alerts): fetched once per person when
 * a screen first needs it, dropped when they sign out, and changed optimistically by the screens.
 */

export type ResourceStatus = 'idle' | 'loading' | 'ready' | 'failed';

export interface ResourceState<T> {
  /** The person this data belongs to, or null when signed out or not known yet. */
  owner: string | null;
  data: T;
  status: ResourceStatus;
}

export interface UserResource<T> {
  subscribe: (listener: () => void) => () => void;
  get: () => ResourceState<T>;
  /** What the server renders: nobody's data. */
  initial: ResourceState<T>;
  /** Loads the data for `owner`, or drops it when nobody is signed in. */
  follow: (owner: string | null) => void;
  /** Changes the data in place (optimistic updates and their roll-back). */
  update: (change: (data: T) => T) => void;
}

export function userResource<T>(fetcher: () => Promise<T>, empty: T): UserResource<T> {
  const initial: ResourceState<T> = { owner: null, data: empty, status: 'idle' };
  let state = initial;
  let request = 0;
  // Changes made before the data has arrived, replayed on top of it so an early tap is never lost.
  let pending: ((data: T) => T)[] = [];
  const listeners = new Set<() => void>();

  const set = (next: ResourceState<T>) => {
    state = next;
    listeners.forEach((listener) => listener());
  };

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    get: () => state,
    initial,
    follow(owner) {
      if (owner === state.owner && (state.status === 'loading' || state.status === 'ready')) return;
      const currentRequest = ++request;
      if (state.owner !== null && owner !== state.owner) pending = [];
      if (!owner) {
        pending = [];
        if (state.owner !== null) set(initial);
        return;
      }
      set({ owner, data: empty, status: 'loading' });
      fetcher()
        .then((data) => {
          if (request !== currentRequest) return;
          const merged = pending.reduce((current, change) => change(current), data);
          pending = [];
          set({ owner, data: merged, status: 'ready' });
        })
        .catch(() => request === currentRequest && set({ owner, data: empty, status: 'failed' }));
    },
    update(change) {
      if (state.status !== 'ready') pending.push(change);
      set({ ...state, data: change(state.data) });
    },
  };
}

/** The data for the signed-in person; `owner` is undefined while that is not known yet. */
export function useUserResource<T>(
  resource: UserResource<T>,
  owner: string | null | undefined,
): ResourceState<T> {
  const current = useSyncExternalStore(resource.subscribe, resource.get, () => resource.initial);
  useEffect(() => {
    if (owner !== undefined) resource.follow(owner);
  }, [resource, owner]);
  return current.owner === owner ? current : resource.initial;
}
