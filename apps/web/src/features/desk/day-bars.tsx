'use client';

import { useState } from 'react';
import { fill, formatDay, formatNumber } from '@findspace/i18n/format';
import type { DeskProps } from './desk-props';

/** One count: the last seven days against the seven before, and a bar a day to point at. */
export function DayBars({
  title,
  days,
  data: { d, locale },
}: {
  title: string;
  days: { day: string; count: number }[];
  data: DeskProps;
}) {
  const [over, setOver] = useState<number>();
  const top = Math.max(1, ...days.map(({ count }) => count));
  const sum = (rows: { count: number }[]) => rows.reduce((total, { count }) => total + count, 0);
  const number = (n: number) => formatNumber(n, locale);
  const pointed = over === undefined ? undefined : days[over];
  const week = sum(days.slice(-7));
  const before = sum(days.slice(-14, -7));
  const first = days[0];
  const last = days.at(-1);
  return (
    <figure className="flex flex-col p-5 md:p-6">
      <figcaption>
        <h3 className="text-[15px] font-medium text-ink">{title}</h3>
        <p className="mt-2 flex flex-wrap items-baseline gap-x-3 tabular-nums">
          <span className="text-[2rem]/none tracking-[-0.03em] text-ink md:text-[2.5rem]/none">
            {number(pointed?.count ?? week)}
          </span>
          <span className="text-sm text-muted">
            {pointed
              ? formatDay(pointed.day, locale)
              : fill(d.overview.week, { before: number(before) })}
          </span>
        </p>
      </figcaption>
      {/* The numbers are in the table below; this picture is for the eye. */}
      <div
        aria-hidden="true"
        onPointerLeave={() => setOver(undefined)}
        className="mt-4 flex h-24 items-end max-sm:h-16 border-b border-line-strong"
      >
        {days.map(({ day, count }, index) => (
          <span
            key={day}
            onPointerEnter={() => setOver(index)}
            className="group flex h-full flex-1 items-end px-px"
          >
            <span
              style={{ height: `${(count / top) * 100}%` }}
              className="block w-full rounded-t-[3px] bg-navy group-hover:bg-accent"
            />
          </span>
        ))}
      </div>
      {first && last && (
        <p aria-hidden="true" className="mt-1.5 flex justify-between text-xs text-muted">
          <span>{formatDay(first.day, locale)}</span>
          <span>{formatDay(last.day, locale)}</span>
        </p>
      )}
    </figure>
  );
}
