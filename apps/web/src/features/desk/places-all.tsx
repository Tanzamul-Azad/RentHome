'use client';

import Link from 'next/link';
import { useCallback, useState } from 'react';
import { placeStates, type DirectoryPlace, type PlaceState } from '@renthome/contracts';
import { fill, formatAgo, formatNumber } from '@renthome/i18n/format';
import { cn } from '@renthome/ui/cn';
import { monthlyAmount } from '@/features/workspace/unit';
import { searchPlaces } from './desk-api';
import type { ConsoleData, SectionProps } from './desk-props';
import { glimpseName } from './glimpse-name';
import { Loaded, More } from './loaded';
import { Thumb } from './queue-list';
import { address } from './route';
import { SearchBox } from './search-box';
import { TakeDown } from './take-down';
import { usePages, useSettled } from './use-fetched';

/** Green can be found by renters, maroon needs its owner, grey is at rest. */
const chip: Record<PlaceState, string> = {
  live: 'bg-tint-mint text-fresh-ink',
  waiting: 'bg-tint-sky text-navy',
  sent_back: 'bg-accent-soft text-accent',
  off: 'bg-subtle text-muted',
  draft: 'bg-subtle text-muted',
};

/** Any place there is, by code, area, owner or state. */
export function PlacesAll({
  data,
  path,
  say,
  onTakenDown,
}: SectionProps & { onTakenDown: () => void }) {
  const { d, locale } = data;
  const words = d.placesView;
  const [query, setQuery] = useState(path[1] ?? '');
  const [state, setState] = useState<PlaceState | null>(null);
  const settled = useSettled(query.trim());
  const pages = usePages(
    useCallback(
      async (from: number | null) => {
        const { places, total } = await searchPlaces(
          { query: settled, state, lister: null },
          from ?? 0,
        );
        const shown = (from ?? 0) + places.length;
        return { rows: places, total, next: shown < total ? shown : null };
      },
      [settled, state],
    ),
  );
  const [leaving, setLeaving] = useState<DirectoryPlace>();
  const number = (n: number) => formatNumber(n, locale);
  return (
    <>
      <div className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_14rem]">
        <SearchBox label={words.search} clear={d.clear} value={query} onChange={setQuery} />
        <select
          aria-label={words.stateLabel}
          className="ui-input"
          value={state ?? ''}
          onChange={({ target }) =>
            setState(placeStates.find((one) => one === target.value) ?? null)
          }
        >
          <option value="">{words.any}</option>
          {placeStates.map((one) => (
            <option key={one} value={one}>
              {words.state[one]}
            </option>
          ))}
        </select>
      </div>
      <Loaded from={pages} d={d} className="h-96">
        {({ rows, next, total = 0 }) =>
          rows.length === 0 ? (
            <p role="status" className="py-6 text-lg text-muted">
              {words.none}
            </p>
          ) : (
            <>
              <PlaceRows places={rows} data={data} onTakeDown={setLeaving} />
              <More
                d={d}
                showing={fill(d.common.showing, { n: number(rows.length), total: number(total) })}
                next={next}
                busy={pages.busy}
                onMore={() => void pages.more()}
              />
            </>
          )
        }
      </Loaded>
      {leaving && (
        <TakeDown
          place={leaving}
          data={data}
          onClose={() => setLeaving(undefined)}
          onDone={() => {
            setLeaving(undefined);
            say({ ok: true, text: fill(words.takeDownDone, { place: leaving.id }) });
            pages.reload();
            onTakenDown();
          }}
        />
      )}
    </>
  );
}

/** Places as rows: what it is, whose, how it stands. Also under a person's account. */
export function PlaceRows({
  places,
  data,
  owner = true,
  onTakeDown,
}: {
  places: DirectoryPlace[];
  data: ConsoleData;
  /** False where the owner is already on the screen. */
  owner?: boolean;
  onTakeDown?: (place: DirectoryPlace) => void;
}) {
  const { d, locale, now } = data;
  const words = d.placesView;
  const ago = (at: string) => formatAgo(new Date(at), new Date(now), locale);
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line-strong bg-surface">
      {places.map((row) => (
        <li key={row.id} className="flex gap-4 p-4 md:px-5">
          <Thumb photo={row.place?.photo ?? null} className="h-16 w-20" />
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-6 gap-y-2">
            <div className="min-w-0 flex-[1_1_16rem]">
              <p className="font-medium text-ink">{glimpseName(row.place, data)}</p>
              <p className="text-sm text-muted tabular-nums">
                {row.id} ·{' '}
                {row.rent === null
                  ? words.noRent
                  : monthlyAmount(row, locale, data.unitText).amount}
              </p>
              {owner && !data.sections.includes('people') && (
                <p className="text-sm text-muted">{row.listerName ?? d.common.gone}</p>
              )}
              {owner && row.lister && data.sections.includes('people') && (
                <a
                  href={address('people', row.lister)}
                  className="relative text-sm text-navy underline-offset-4 after:absolute after:-inset-x-2 after:-inset-y-3.5 hover:underline"
                >
                  {row.listerName ?? d.common.gone}
                </a>
              )}
            </div>
            <div className="min-w-0 flex-[0_1_14rem] text-sm text-muted">
              <span
                className={cn('inline-block rounded-full px-3 py-1 font-medium', chip[row.state])}
              >
                {words.state[row.state]}
              </span>
              <p className="mt-1">
                {row.state === 'live'
                  ? row.confirmedAt
                    ? fill(words.confirmed, { ago: ago(row.confirmedAt) })
                    : words.unconfirmed
                  : fill(words.added, { ago: ago(row.createdAt) })}
              </p>
              {row.openReports > 0 && (
                <p className="text-accent">
                  {fill(words.reports, { n: formatNumber(row.openReports, locale) })}
                </p>
              )}
            </div>
            {row.state === 'live' && (
              <div className="flex gap-x-5 text-sm font-medium">
                <Link
                  href={`/${locale}/listing/${row.id}`}
                  className="inline-flex min-h-11 items-center text-navy underline-offset-4 hover:underline"
                >
                  {d.seeListing}
                </Link>
                {onTakeDown && (
                  <button
                    type="button"
                    onClick={() => onTakeDown(row)}
                    className="min-h-11 text-accent underline-offset-4 hover:underline"
                  >
                    {words.takeDown}
                  </button>
                )}
              </div>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
