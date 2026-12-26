'use client';

import { dayCounts, queueNames, type Overview, type QueueName } from '@findspace/contracts';
import { ArrowRight, Check } from 'lucide-react';
import { fill, formatAgo, formatDay, formatNumber } from '@findspace/i18n/format';
import { cn } from '@findspace/ui/cn';
import { WorkspaceHead } from '@/features/workspace/shared';
import { DayBars } from './day-bars';
import { fetchPilot } from './desk-api';
import { DeskPilot } from './desk-pilot';
import type { DeskProps, SectionProps } from './desk-props';
import { Loaded } from './loaded';
import { address } from './route';
import { useFetched } from './use-fetched';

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

/** Every queue keeps its own ground, so the eye finds it again; an empty one turns light. */
const grounds: Record<QueueName, string> = {
  places: 'bg-navy',
  reports: 'bg-accent',
  questions: 'bg-midnight',
  stories: 'bg-midnight-2',
};

/** Each queue as a door to its section. The one that has waited longest is marked: start there. */
function Queues({ mine, seen, data }: { mine: QueueName[]; seen: Overview; data: DeskProps }) {
  const { d, locale, now } = data;
  const longest = mine
    .map((name) => seen.queues[name].oldest)
    .filter((oldest) => oldest !== null)
    .sort()[0];
  return (
    <ul className="grid gap-3 sm:auto-cols-fr sm:grid-cols-2 xl:grid-flow-col xl:grid-cols-none">
      {mine.map((name) => {
        const { waiting, oldest } = seen.queues[name];
        return (
          <li key={name}>
            <a
              href={address(name)}
              className={cn(
                'group flex h-full flex-col rounded-lg p-5 max-sm:grid max-sm:grid-cols-[minmax(0,1fr)_auto_auto] max-sm:items-center max-sm:gap-x-3 max-sm:py-4 md:p-6',
                waiting === 0
                  ? 'border border-line-strong bg-surface text-muted hover:border-navy'
                  : [
                      'text-on-midnight -outline-offset-4 focus-visible:outline-on-midnight',
                      grounds[name],
                    ],
              )}
            >
              <span className="flex items-center justify-between text-[17px] font-medium max-sm:contents">
                {d.nav[name]}
                <ArrowRight
                  aria-hidden="true"
                  className="size-5 max-sm:col-start-3 max-sm:row-span-2 max-sm:row-start-1 motion-safe:transition-transform motion-safe:duration-200 group-hover:translate-x-1"
                  strokeWidth={1.6}
                />
              </span>
              <span className="text-[2.75rem]/none font-medium tracking-[-0.055em] tabular-nums max-sm:col-start-2 max-sm:row-span-2 max-sm:row-start-1 sm:mt-10 sm:text-[4.5rem]/none md:text-[6rem]/none">
                {formatNumber(waiting, locale)}
              </span>
              <span
                className={cn(
                  'flex items-center gap-1.5 self-start text-sm max-sm:col-start-1 max-sm:mt-1 max-sm:justify-self-start sm:mt-5 sm:min-h-8',
                  !!oldest && oldest === longest
                    ? 'rounded-full bg-sun px-3 py-1 font-medium text-ink max-sm:px-2.5 max-sm:text-[0.8125rem] max-sm:whitespace-nowrap'
                    : waiting > 0 && 'text-on-midnight/75',
                )}
              >
                {oldest ? (
                  fill(d.overview.since, {
                    ago: formatAgo(new Date(oldest), new Date(now), locale),
                  })
                ) : (
                  <>
                    <Check aria-hidden="true" className="size-4 text-fresh-ink" strokeWidth={1.8} />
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
