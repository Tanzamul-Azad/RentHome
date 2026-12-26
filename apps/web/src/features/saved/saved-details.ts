import { useEffect, useState } from 'react';
import { ListingDetails, type ListingDetail } from '@findspace/contracts';
import { api } from '@/lib/api';

/** The API answers at most this many ids per request. */
const PER_REQUEST = 100;
/** Details are asked again after this long, since freshness and costs change. */
const KEEP_MS = 5 * 60_000;

interface Known {
  /** null: the place is no longer shown in search. */
  detail: ListingDetail | null;
  at: number;
}

// Shared by the saved list and comparison, so switching between them asks only for new ids.
// Replaced, never changed in place: render reads a snapshot from state, as React requires.
let cache: ReadonlyMap<string, Known> = new Map();

async function load(ids: string[]): Promise<ReadonlyMap<string, Known>> {
  const chunks: string[][] = [];
  for (let start = 0; start < ids.length; start += PER_REQUEST)
    chunks.push(ids.slice(start, start + PER_REQUEST));
  const answers = await Promise.all(
    chunks.map((chunk) =>
      api(`/v1/listings/details?ids=${encodeURIComponent(chunk.join(','))}`, {
        schema: ListingDetails,
      }),
    ),
  );
  const found = new Map(answers.flatMap((answer) => answer.listings).map((d) => [d.id, d]));
  const at = Date.now();
  const next = new Map(cache);
  for (const id of ids) next.set(id, { detail: found.get(id) ?? null, at });
  cache = next;
  return next;
}

const isCurrent = (entry: Known | undefined, now: number) =>
  entry !== undefined && now - entry.at < KEEP_MS;

export type SavedDetails =
  | { status: 'loading' | 'failed'; retry: () => void }
  | { status: 'ready'; detail: (id: string) => ListingDetail | null };

/**
 * Public details of the saved places. Only ids not known yet are asked for, so removing a place
 * (or Undo) never shows the loading state again.
 */
export function useSavedDetails(ids: ReadonlySet<string>): SavedDetails {
  const [known, setKnown] = useState(() => cache);
  const [failed, setFailed] = useState<string | null>(null);
  const [checkedAt] = useState(() => Date.now());
  const missing = [...ids].filter((id) => !isCurrent(known.get(id), checkedAt)).join(',');

  useEffect(() => {
    if (!missing || failed === missing) return;
    let live = true;
    load(missing.split(',')).then(
      (next) => live && setKnown(next),
      () => live && setFailed(missing),
    );
    return () => {
      live = false;
    };
  }, [missing, failed]);

  const retry = () => setFailed(null);
  if (missing) return { status: failed === missing ? 'failed' : 'loading', retry };
  return { status: 'ready', detail: (id) => known.get(id)?.detail ?? null };
}
