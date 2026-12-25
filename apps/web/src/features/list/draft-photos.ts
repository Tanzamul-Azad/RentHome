'use client';

import { useSyncExternalStore } from 'react';
import type { PhotoKind } from '@renthome/contracts';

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

const DATABASE = 'bharaghor';
const STORE = 'list-photos';
const KEY = 'draft';
const none: DraftPhoto[] = [];

let photos = none;
let opened: Promise<void> | undefined;
const listeners = new Set<() => void>();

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
      const request = run(db.transaction(STORE, mode).objectStore(STORE));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

function emit(next: DraftPhoto[]) {
  photos = next;
  listeners.forEach((listener) => listener());
}

/** Reads what an earlier visit left, once. Blocked storage leaves the photos in memory only. */
function open() {
  opened ??= onStore('readonly', (store) => store.get(KEY) as IDBRequest<unknown>)
    .then((saved) => {
      if (Array.isArray(saved) && photos === none) emit(saved as DraftPhoto[]);
    })
    .catch(() => undefined);
  return opened;
}

export async function draftPhotos(): Promise<DraftPhoto[]> {
  await open();
  return photos;
}

export function saveDraftPhotos(next: DraftPhoto[]) {
  emit(next.length ? next : none);
  void onStore('readwrite', (store): IDBRequest =>
    next.length ? store.put(next, KEY) : store.delete(KEY),
  ).catch(() => undefined);
}

export function useDraftPhotos(): DraftPhoto[] {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      void open();
      return () => {
        listeners.delete(listener);
      };
    },
    () => photos,
    () => none,
  );
}
