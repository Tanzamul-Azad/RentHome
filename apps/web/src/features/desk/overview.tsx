'use client';

import { dayCounts, queueNames, type Overview, type QueueName } from '@renthome/contracts';
import { ArrowRight, Check } from 'lucide-react';
import { fill, formatAgo, formatDay, formatNumber } from '@renthome/i18n/format';
import { cn } from '@renthome/ui/cn';
import { WorkspaceHead } from '@/features/workspace/shared';
import { DayBars } from './day-bars';
import { fetchPilot } from './desk-api';
import { DeskPilot } from './desk-pilot';
import type { DeskProps, SectionProps } from './desk-props';
import { Loaded } from './loaded';
import { address } from './route';
import { useFetched } from './use-fetched';

const DAY = 24 * 60 * 60 * 1000;

/** What waits for a person, how busy the last four weeks were, and how the service is doing. */
export function OverviewSection({ data, overview }: SectionProps) {
  const { d, locale } = data;
  const pilot = useFetched(fetchPilot);
  // Only the queues this member of staff can work on.
  const mine = queueNames.filter((name) => data.sections.includes(name));
  return (
    <Loaded from={overview} d={d} className="h-[36rem]">
      {(seen) => {
        const waiting = mine.reduce((sum, name) => sum + seen.queues[name].waiting, 0);
        return (
          <>
            <WorkspaceHead
              title={
                waiting === 0
                  ? d.overview.none
                  : waiting === 1
                    ? d.overview.one
                    : fill(d.overview.many, { n: formatNumber(waiting, locale) })
              }
              lede={waiting === 0 ? d.overview.noneLede : d.overview.lede}
            />
            {mine.length > 0 && <Queues mine={mine} seen={seen} data={data} />}
            <Activity seen={seen} data={data} />
            <section aria-labelledby="health" className="mt-12">
              <h2 id="health" className="mb-5 text-2xl tracking-tight text-ink">
                {d.overview.health}
              </h2>
              <Loaded from={pilot} d={d} className="h-96">
                {(measures) => <DeskPilot measures={measures} data={data} />}
              </Loaded>
            </section>
          </>
        );
      }}
    </Loaded>
  );
}

/** Each queue as a door to its section. A wait of more than a day is marked. */
function Queues({ mine, seen, data }: { mine: QueueName[]; seen: Overview; data: DeskProps }) {
  const { d, locale, now } = data;
  return (
    <ul className="grid overflow-hidden rounded-lg bg-midnight text-on-midnight sm:auto-cols-fr sm:grid-cols-2 xl:grid-flow-col xl:grid-cols-none">
      {mine.map((name) => {
        const { waiting, oldest } = seen.queues[name];
        const late = oldest !== null && now - Date.parse(oldest) > DAY;
        return (
          <li key={name} className="border-on-midnight/15 not-first:border-t sm:border-l">
            <a
              href={address(name)}
              className="group flex h-full flex-col p-5 -outline-offset-4 hover:bg-midnight-2 focus-visible:outline-on-midnight max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto_auto] max-sm:items-center max-sm:gap-x-4 max-sm:py-4 md:p-6"
            >
              <span className="flex items-center justify-between text-[15px] font-medium max-sm:contents">
                {d.nav[name]}
                <ArrowRight
                  aria-hidden="true"
                  className="size-4.5 text-on-midnight-muted group-hover:text-on-midnight max-sm:col-start-3 max-sm:row-span-2 max-sm:row-start-1"
                  strokeWidth={1.6}
                />
              </span>
              <span
                className={cn(
                  'text-[2.75rem]/none tracking-[-0.04em] tabular-nums max-sm:col-start-2 max-sm:row-span-2 max-sm:row-start-1 sm:mt-5 sm:text-[4rem]/none md:text-[5rem]/none',
                  waiting === 0 && 'text-on-midnight-muted',
                )}
              >
                {formatNumber(waiting, locale)}
              </span>
              <span className="flex items-center gap-1.5 text-sm text-on-midnight-muted max-sm:col-start-1 sm:mt-3">
                {oldest ? (
                  <span className={cn(late && 'font-medium text-on-midnight')}>
                    {fill(d.overview.since, {
                      ago: formatAgo(new Date(oldest), new Date(now), locale),
                    })}
                  </span>
                ) : (
                  <>
                    <Check aria-hidden="true" className="size-4" strokeWidth={1.8} />
                    {d.overview.clear}
                  </>
                )}
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}

function Activity({ seen, data }: { seen: Overview; data: DeskProps }) {
  const { d, locale } = data;
  return (
    <section aria-labelledby="activity" className="mt-12">
      <h2 id="activity" className="text-2xl tracking-tight text-ink">
        {d.overview.activity}
      </h2>
      <p className="mt-1 mb-5 text-muted">{d.overview.activityLede}</p>
      <div className="grid gap-px overflow-hidden rounded-lg border border-line-strong bg-line *:bg-surface sm:grid-cols-2">
        {dayCounts.map((name) => (
          <DayBars
            key={name}
            title={d.overview[name]}
            days={seen.days.map((day) => ({ day: day.day, count: day[name] }))}
            data={data}
          />
        ))}
      </div>
      <details className="mt-3">
        <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-medium text-navy underline-offset-4 hover:underline">
          {d.overview.table}
        </summary>
        <div className="mt-2 max-h-96 overflow-auto rounded-lg border border-line-strong bg-surface">
          <table className="w-full text-right text-sm tabular-nums">
            <thead className="sticky top-0 bg-subtle text-muted max-sm:text-[0.8125rem]">
              <tr>
                <th scope="col" className="px-4 py-2.5 text-left font-medium max-sm:pr-1">
                  {d.overview.day}
                </th>
                {dayCounts.map((name) => (
                  <th
                    key={name}
                    scope="col"
                    className="px-4 py-2.5 font-medium max-sm:px-1.5 max-sm:last:pr-4"
                  >
                    {d.overview[name]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {seen.days.toReversed().map((day) => (
                <tr key={day.day}>
                  <th
                    scope="row"
                    className="px-4 py-2 text-left font-normal whitespace-nowrap text-ink max-sm:pr-1"
                  >
                    {formatDay(day.day, locale)}
                  </th>
                  {dayCounts.map((name) => (
                    <td key={name} className="px-4 py-2 max-sm:px-1.5 max-sm:last:pr-4">
                      {formatNumber(day[name], locale)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
