import type { ReactNode } from 'react';
import { formatDay } from '@findspace/i18n/format';
import type { ConsoleData } from './desk-props';
import { dhakaDay } from './months';

const DAY = 24 * 60 * 60 * 1000;

/** A long record, newest first, under the days it happened on: "Today", "Yesterday", "7 Dec". */
export function ByDay<Row extends { id: number | string; at: string }>({
  rows,
  data: { d, locale, now },
  children,
}: {
  rows: Row[];
  data: ConsoleData;
  children: (rows: Row[]) => ReactNode;
}) {
  const days = new Map<string, Row[]>();
  for (const row of rows) {
    const day = dhakaDay(Date.parse(row.at));
    days.set(day, [...(days.get(day) ?? []), row]);
  }
  const name = (day: string) => {
    if (day === dhakaDay(now)) return d.logView.today;
    if (day === dhakaDay(now - DAY)) return d.logView.yesterday;
    return formatDay(day, locale);
  };
  return (
    <div className="grid gap-8">
      {[...days].map(([day, its]) => (
        <section key={day} aria-labelledby={`day-${day}`}>
          <h2 id={`day-${day}`} className="mb-3 text-lg text-ink">
            {name(day)}
          </h2>
          <div className="rounded-lg border border-line-strong bg-surface px-4 md:px-6">
            {children(its)}
          </div>
        </section>
      ))}
    </div>
  );
}
