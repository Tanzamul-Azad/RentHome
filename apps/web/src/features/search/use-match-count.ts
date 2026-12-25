import { useEffect, useState } from 'react';
import { api, type Schema } from '@/lib/api';

const COUNT = '/v1/listings/count';
/** Long enough for a few quick taps to become one question. */
const SETTLE_MS = 180;

const countOf: Schema<number> = {
  safeParse(value) {
    const total = (value as { total?: unknown } | null)?.total;
    return typeof total === 'number' ? { success: true, data: total } : { success: false };
  },
};

/**
 * How many places the search in `href` finds, asked from the API whenever it changes. The page
 * already knows the answer for the filters it opened with. `total` is null when the API could not
 * say; while `waiting`, it is still the previous answer.
 */
export function useMatchCount(href: string, known: number) {
  const [answer, setAnswer] = useState<{ href: string; total: number | null }>({
    href,
    total: known,
  });
  const waiting = answer.href !== href;

  useEffect(() => {
    if (!waiting) return;
    const asking = new AbortController();
    const timer = setTimeout(async () => {
      const query = href.split('?')[1] ?? '';
      const total = await api(`${COUNT}?${query}`, {
        schema: countOf,
        signal: asking.signal,
      }).catch(() => null);
      if (!asking.signal.aborted) setAnswer({ href, total });
    }, SETTLE_MS);
    return () => {
      clearTimeout(timer);
      asking.abort();
    };
  }, [href, waiting]);

  return { total: answer.total, waiting };
}
