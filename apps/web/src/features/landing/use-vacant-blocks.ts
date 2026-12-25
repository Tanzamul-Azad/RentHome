'use client';

import { useEffect, useState } from 'react';
import { api, type Schema } from '@/lib/api';
import type { BlockTable, VacantBlock } from './near';

/** How often the hero asks again while someone is looking at it. The API answers from its cache. */
const EVERY_MS = 20_000;

interface Counts {
  blocks: { block: string; count: number; confirmedAt: string }[];
}

/** Hand-written instead of Zod, so the landing's first load stays small. */
const counts: Schema<Counts> = {
  safeParse(value) {
    const body = value as Partial<Counts> | null;
    return Array.isArray(body?.blocks) &&
      body.blocks.every(
        (entry) => typeof entry.count === 'number' && typeof entry.confirmedAt === 'string',
      )
      ? { success: true, data: body as Counts }
      : { success: false };
  },
};

/**
 * What is vacant per block, kept current while the tab is in view. An owner's answer shows here
 * within seconds: the API drops its cached answer as soon as a place changes.
 */
export function useVacantBlocks(initial: VacantBlock[] | null, table: BlockTable) {
  const [blocks, setBlocks] = useState(initial);
  const [checkedAt, setCheckedAt] = useState<number>();

  useEffect(() => {
    let asking: AbortController | undefined;
    const ask = async () => {
      if (document.visibilityState !== 'visible') return;
      asking?.abort();
      asking = new AbortController();
      try {
        const found = await api('/v1/listings/summary', {
          schema: counts,
          fresh: true,
          signal: asking.signal,
        });
        setBlocks(
          found.blocks.flatMap((entry) => {
            const block = table[entry.block];
            return block ? [{ ...block, count: entry.count, confirmedAt: entry.confirmedAt }] : [];
          }),
        );
        setCheckedAt(Date.now());
      } catch {
        // Keep the last good numbers; the next round tries again.
      }
    };
    void ask();
    const timer = setInterval(ask, EVERY_MS);
    document.addEventListener('visibilitychange', ask);
    return () => {
      asking?.abort();
      clearInterval(timer);
      document.removeEventListener('visibilitychange', ask);
    };
  }, [table]);

  return { blocks, checkedAt };
}
