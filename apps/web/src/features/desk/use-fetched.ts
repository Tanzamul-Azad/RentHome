'use client';

import { useCallback, useEffect, useState } from 'react';

export interface Fetched<T> {
  /** The latest answer; it stays while a newer one is on its way. */
  data: T | undefined;
  failed: boolean;
  reload: () => void;
  /** Changes the answer in place, before the next reload confirms it. */
  change: (next: (data: T) => T) => void;
}

/** What a section shows, read when it opens and never kept. `fetcher` must be the same function
    between renders; a new one is a new question. */
export function useFetched<T>(fetcher: () => Promise<T>): Fetched<T> {
  const [answer, setAnswer] = useState<{ data?: T; failed: boolean }>({ failed: false });
  const [turn, setTurn] = useState(0);
  useEffect(() => {
    let live = true;
    fetcher().then(
      (data) => live && setAnswer({ data, failed: false }),
      () => live && setAnswer((old) => ({ ...old, failed: true })),
    );
    return () => {
      live = false;
    };
  }, [fetcher, turn]);
  const reload = useCallback(() => setTurn((n) => n + 1), []);
  const change = useCallback(
    (next: (data: T) => T) =>
      setAnswer((old) => (old.data === undefined ? old : { ...old, data: next(old.data) })),
    [],
  );
  return { data: answer.data, failed: answer.failed, reload, change };
}

export interface Page<T> {
  rows: T[];
  /** Where the next page starts; null at the end. */
  next: number | null;
  total?: number;
}

/** A long list read a page at a time. `fetcher` must be stable, as in useFetched. */
export function usePages<T>(fetcher: (from: number | null) => Promise<Page<T>>) {
  const load = useCallback(() => fetcher(null), [fetcher]);
  const { data, failed, reload, change } = useFetched(load);
  const [busy, setBusy] = useState(false);
  const more = async () => {
    if (busy || !data?.next) return;
    setBusy(true);
    try {
      const page = await fetcher(data.next);
      change((old) => (old === data ? { ...page, rows: [...old.rows, ...page.rows] } : old));
    } finally {
      setBusy(false);
    }
  };
  return { data, failed, reload, change, busy, more };
}

/** `value` once it has stood still for a moment, so a search runs per word and not per key. */
export function useSettled<T>(value: T, wait = 300): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), wait);
    return () => clearTimeout(timer);
  }, [value, wait]);
  return settled;
}
