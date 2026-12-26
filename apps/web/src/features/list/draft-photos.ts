'use client';

import { useSyncExternalStore } from 'react';
import type { PhotoKind } from '@findspace/contracts';

/*
 * Photos of a draft that is not on the account yet. They stay in this browser's own database, so
 * closing the tab or opening the SMS app for a sign-in code does not lose them. Nothing leaves the
 * device until the lister sends the place.
 */

export interface DraftPhoto {
  id: string;
  kind: PhotoKind;
  data: Blob;
}

const DATABASE = 'findspace';
const STORE = 'list-photos';
const keyFor = (place: string | null) => (place ? 'place:' + place : 'local');
const none: DraftPhoto[] = [];
const loaded = new Map<string, DraftPhoto[]>();
const reads = new Map<string, Promise<void>>();
const listeners = new Set<() => void>();
let writes = Promise.resolve();
let generation = 0;
export const photoGeneration = () => generation;

const database = () =>
  new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

async function onStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await database();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction(STORE, mode);
      const request = run(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

function emit(key: string, next: DraftPhoto[]) {
  loaded.set(key, next.length ? next : none);
  listeners.forEach((listener) => listener());
}

// Serialise updates so a slow write cannot undo removal, transfer or sign-out.
function write(run: (store: IDBObjectStore) => IDBRequest) {
  writes = writes
    .then(() => onStore('readwrite', run))
    .then(() => undefined)
    .catch(() => undefined);
  return writes;
}

export async function draftPhotos(place: string | null): Promise<DraftPhoto[]> {
  const key = keyFor(place);
  if (!loaded.has(key)) {
    const current = generation;
    if (!reads.has(key)) {
      reads.set(
        key,
        writes
          .then(() => onStore('readonly', (store) => store.get(key) as IDBRequest<unknown>))
          .then((saved) => {
            if (generation === current && !loaded.has(key))
              emit(key, Array.isArray(saved) ? (saved as DraftPhoto[]) : none);
          })
          .catch(() => undefined),
      );
    }
    await reads.get(key);
  }
  return loaded.get(key) ?? none;
}

export function saveDraftPhotos(place: string | null, next: DraftPhoto[]) {
  const key = keyFor(place);
  emit(key, next);
  return write((store) => (next.length ? store.put(next, key) : store.delete(key)));
}

/** The first create gives this draft an account ID. Transfer only its pending uploads. */
export async function attachDraftPhotos(place: string) {
  const current = generation;
  const waiting = await draftPhotos(null);
  if (current !== generation || !waiting.length) return;
  const local = keyFor(null);
  const account = keyFor(place);
  emit(account, waiting);
  emit(local, none);
  await write((store) => {
    store.put(waiting, account);
    return store.delete(local);
  });
}

export function clearDraftPhotos() {
  generation++;
  reads.clear();
  loaded.clear();
  listeners.forEach((listener) => listener());
  void write((store) => store.clear());
}

export function useDraftPhotos(place: string | null): DraftPhoto[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      void draftPhotos(place);
      return () => {
        listeners.delete(listener);
      };
    },
    () => loaded.get(keyFor(place)) ?? none,
    () => none,
  );
}
