'use client';

import type { Reviewed, StaffReport } from '@findspace/contracts';
import { History } from 'lucide-react';
import { formatAgo } from '@findspace/i18n/format';
import { cn } from '@findspace/ui/cn';
import type { DeskProps } from './desk-props';
import { glimpseName } from './glimpse-name';
import { Nothing } from './loaded';
import { Thumb } from './queue-list';

type Outcome = keyof DeskProps['d']['outcome'];

/** Green let a place through, maroon stopped one, grey changed nothing. */
const chip: Record<Outcome, string> = {
  approved: 'bg-tint-mint text-fresh-ink',
  sent_back: 'bg-sun-soft text-accent',
  actioned: 'bg-sun-soft text-accent',
  dismissed: 'bg-subtle text-muted',
};

/** The record: recent decisions with what they were about, why, and when, newest first. */
export function DeskDecided({
  decided = [],
  closed = [],
  data,
}: {
  decided?: Reviewed[];
  closed?: StaffReport[];
  data: DeskProps;
}) {
  const { d, locale, now } = data;
  const rows = [
    ...decided.map((row) => ({
      key: `${row.listing}-${row.at}`,
      outcome: row.decision as Outcome,
      place: row.place,
      why: row.reason ? data.sentBackReason[row.reason] : null,
      note: row.note,
      at: row.at,
    })),
    ...closed.map((row) => ({
      key: row.reference,
      outcome: (row.status === 'actioned' ? 'actioned' : 'dismissed') as Outcome,
      place: row.place,
      why: `${data.reportReason[row.reason]} · ${row.reference}`,
      note: row.decisionNote,
      at: row.decidedAt ?? row.createdAt,
    })),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));

  if (rows.length === 0) return <Nothing icon={History}>{d.logView.none}</Nothing>;
  return (
    <ol className="divide-y divide-line overflow-hidden rounded-lg border border-line-strong bg-surface">
      {rows.map(({ key, outcome, place, why, note, at }) => (
        <li key={key} className="flex gap-4 p-4 md:items-center md:gap-6 md:px-5">
          <Thumb photo={place?.photo ?? null} className="h-16 w-20" />
          <div className="grid min-w-0 flex-1 gap-x-6 gap-y-1 md:grid-cols-[minmax(0,3fr)_minmax(0,5fr)_9rem] md:items-center">
            <p className="font-medium text-ink">
              {glimpseName(place, data)}
              {why && <span className="block text-sm font-normal text-muted">{why}</span>}
            </p>
            <p className="text-[15px] wrap-anywhere text-ink">{note}</p>
            <p className="flex items-center gap-3 text-sm text-muted md:flex-col md:items-end md:gap-1">
              <span className={cn('rounded-full px-3 py-1 font-medium', chip[outcome])}>
                {d.outcome[outcome]}
              </span>
              <time dateTime={at}>{formatAgo(new Date(at), new Date(now), locale)}</time>
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
