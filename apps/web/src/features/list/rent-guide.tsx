'use client';

import { useEffect, useState } from 'react';
import type { Category } from '@findspace/contracts';
import { fill, formatNumber, formatTaka } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { api, type Schema } from '@/lib/api';
import type { BlockOption, ListText } from './step-types';

interface Range {
  low: number;
  high: number;
  count: number;
  /** The area it is for, or null when it covers all of them. */
  area: string | null;
}

const guide: Schema<{ range: Range | null }> = {
  safeParse(value) {
    const range = (value as { range?: Partial<Range> | null } | null)?.range;
    const known =
      range === null ||
      (typeof range?.low === 'number' &&
        typeof range.high === 'number' &&
        typeof range.count === 'number');
    return known ? { success: true, data: { range: range as Range | null } } : { success: false };
  },
};

interface RentGuideProps {
  category: Category | null;
  block: BlockOption | undefined;
  /** The full monthly total, or null while a part of it is unknown. */
  monthly: number | null;
  /** The place being edited, so it is not compared with itself. */
  placeId: string | null;
  locale: Locale;
  t: ListText;
}

/**
 * What places like this one cost now, from what renters can see today. It says what is on offer,
 * never what is fair, and says nothing when too few are listed.
 */
export function RentGuide({ category, block, monthly, placeId, locale, t }: RentGuideProps) {
  const query =
    category &&
    new URLSearchParams({
      type: category,
      ...(block && { area: block.areaId }),
      ...(placeId && { not: placeId }),
    }).toString();
  const [found, setFound] = useState<{ query: string; range: Range | null }>();
  useEffect(() => {
    if (!query) return;
    const stop = new AbortController();
    api(`/v1/rent-guide?${query}`, { schema: guide, signal: stop.signal }).then(
      ({ range }) => setFound({ query, range }),
      () => undefined, // A help, not a need: without it the form is complete.
    );
    return () => stop.abort();
  }, [query]);

  const range = found && found.query === query ? found.range : null;
  if (!range || !category) return null;
  const c = t.list.cost;
  const taka = (value: number) => formatTaka(value, locale);
  const span = fill(c.guideRange, { low: taka(range.low), high: taka(range.high) });
  // The scale runs a little past both ends, and further if their total lies outside.
  const from = Math.min(range.low, monthly ?? range.low) * 0.9;
  const to = Math.max(range.high, monthly ?? range.high) * 1.1;
  const at = (value: number) => `${(((value - from) / (to - from)) * 100).toFixed(1)}%`;
  return (
    <section
      aria-labelledby="rent-guide"
      className="motion-feedback rounded-xl bg-tint-sky p-5 md:p-8"
    >
      <h2 id="rent-guide" className="text-[1.375rem] leading-snug tracking-[-0.02em]">
        {fill(range.area ? c.guideTitle : c.guideTitleAll, {
          category: t.categories[category],
          area: block?.area ?? '',
        })}
      </h2>
      <p className="mt-1 text-[15px] text-muted">
        {fill(c.guide, { count: formatNumber(range.count, locale) })}
      </p>
      <div aria-hidden="true" className="relative mt-12 mb-9 h-2 rounded-full bg-surface">
        <span
          className="absolute inset-y-0 rounded-full bg-navy"
          style={{ left: at(range.low), right: `calc(100% - ${at(range.high)})` }}
        />
        <span
          className="absolute top-4 -translate-x-1/2 text-[17px] font-medium whitespace-nowrap tabular-nums"
          style={{ left: `clamp(5rem, ${at((range.low + range.high) / 2)}, calc(100% - 5rem))` }}
        >
          {span}
        </span>
        {monthly !== null && (
          <span
            className="absolute -top-9 flex -translate-x-1/2 flex-col items-center gap-1"
            style={{ left: at(monthly) }}
          >
            <span className="rounded-full bg-midnight px-2.5 py-0.5 text-[13px] whitespace-nowrap text-canvas">
              {c.yours}
            </span>
            <span className="size-4 rounded-full border-2 border-surface bg-midnight" />
          </span>
        )}
      </div>
      <p className="sr-only">{span}</p>
      {monthly === null && <p className="text-[15px] text-muted">{c.guidePartial}</p>}
    </section>
  );
}
