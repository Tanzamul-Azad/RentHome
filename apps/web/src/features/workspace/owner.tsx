'use client';

import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import type { AvailabilityAction, ListerPlace } from '@renthome/contracts';
import { ArrowUpRight, Building2, Clock3, Eye, EyeOff, ShieldCheck, Wallet } from 'lucide-react';
import { fill, formatNumber, formatShortDate } from '@renthome/i18n/format';
import { cn } from '@renthome/ui/cn';
import { StartButton } from '@/features/list/start-button';
import { formatTotal } from '@/features/listing/format-total';
import { KpiRow } from './kpi';
import { ProCard } from './pro-card';
import { SetupGuide, type Step } from './setup-guide';
import { toUnit } from './unit';
import { Checks, Cover, Segmented, Shell, primary, secondary, type Unit } from './shared';
import type { WorkspaceProps } from './workspace-page';
import { usePreview } from './use-preview';

const filters = ['all', 'live', 'hidden', 'review', 'rented'] as const;
type Filter = (typeof filters)[number];
type State = Exclude<Filter, 'all'>;
type Tab = 'listings' | 'verification';
// 'guide' hides the setup guide and 'notify' asks to hear about Owner Pro; both stay on this device.
type Preference = { id: string; action: 'guide' | 'notify'; at: number };
function valid(c: unknown): c is Preference {
  return (
    !!c &&
    typeof c === 'object' &&
    'id' in c &&
    typeof c.id === 'string' &&
    'action' in c &&
    (c.action === 'guide' || c.action === 'notify') &&
    'at' in c &&
    typeof c.at === 'number'
  );
}
// A place leaves search when its vacancy is not confirmed within this window (API
// LISTING_CONFIRM_WINDOW_DAYS).
const windowMs = 14 * 24 * 3600000;
const stateChip: Record<State, string> = {
  live: 'bg-tint-mint text-fresh-ink',
  hidden: 'bg-accent-soft text-accent',
  review: 'bg-tint-sky text-navy',
  rented: 'bg-subtle text-muted',
};
const checksDone = (row: Unit) => row.checks.filter((c) => c.date).length;

/** What happened to an availability change: saved, overtaken by a newer version, or not saved. */
export type ChangeResult = 'saved' | 'conflict' | 'failed';

export function Owner(
  props: WorkspaceProps & {
    resume: string;
    places: ListerPlace[];
    onChange: (place: ListerPlace, action: AvailabilityAction) => Promise<ChangeResult>;
  },
) {
  const { t, locale, now, places } = props;
  const rows = places.map((place) => toUnit(place, locale, props.unitText));
  const byId = new Map(places.map((place) => [place.id, place]));
  const [tab, setTab] = useState<Tab>('listings');
  const [filter, setFilter] = useState<Filter>('all');
  const [busy, setBusy] = useState<string>();
  const [notice, setNotice] = useState<ChangeResult>();
  const { items, save, memory } = usePreview('host', valid);
  const number = (n: number) => formatNumber(n, locale);
  function availability(row: Unit): State {
    const place = byId.get(row.id);
    if (!place || place.review !== 'approved') return 'review';
    if (place.availability === 'rented') return 'rented';
    if (place.availability === 'paused' || !place.confirmedAt) return 'hidden';
    return now - Date.parse(place.confirmedAt) >= windowMs ? 'hidden' : 'live';
  }
  const lastConfirmed = (row: Unit) => (row.confirmedAt ? Date.parse(row.confirmedAt) : null);
  async function update(row: Unit, action: AvailabilityAction) {
    const place = byId.get(row.id);
    if (!place || busy) return;
    setBusy(row.id);
    setNotice(await props.onChange(place, action));
    setBusy(undefined);
  }
  function actions(row: Unit) {
    const state = availability(row);
    if (byId.get(row.id)?.review === 'draft')
      return (
        <Link className={primary} href={`/${locale}/list/place`}>
          {t.finish}
        </Link>
      );
    if (state === 'review')
      return (
        <button type="button" className={secondary} onClick={() => setTab('verification')}>
          {t.details}
        </button>
      );
    const working = busy === row.id;
    return (
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={primary}
          disabled={working}
          onClick={() => void update(row, state === 'rented' ? 'reopen' : 'confirm')}
        >
          {state === 'rented' ? t.reopen : t.confirm}
        </button>
        {state !== 'rented' && (
          <button
            type="button"
            className={secondary}
            disabled={working}
            onClick={() => void update(row, 'rented')}
          >
            {t.rent}
          </button>
        )}
      </div>
    );
  }
  function preview(row: Unit) {
    // Only an approved place has a public page.
    if (byId.get(row.id)?.review !== 'approved') return null;
    return (
      <Link
        className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-navy underline underline-offset-4"
        href={`/${locale}/listing/${row.id}`}
      >
        {t.preview}
        <ArrowUpRight size={16} aria-hidden="true" />
      </Link>
    );
  }
  const filtered = (key: Filter) => rows.filter((r) => key === 'all' || availability(r) === key);
  const live = filtered('live');
  const urgent = filter === 'all' ? filtered('hidden')[0] : undefined;
  const list = filtered(filter).filter((r) => urgent !== r);
  const has = (kind: Unit['checks'][number]['kind']) =>
    rows.some((r) => r.checks.some((c) => c.kind === kind && c.date));
  const goButton = (label: string, onClick: () => void) => (
    <button type="button" className={primary} onClick={onClick}>
      {label}
    </button>
  );
  const steps: Step[] = [
    {
      id: 'add',
      done: rows.length > 0,
      go: <StartButton locale={locale} start={t.steps.add.go} resume={props.resume} />,
    },
    {
      id: 'permission',
      done: has('owner_permission'),
      go: goButton(t.steps.permission.go, () => setTab('verification')),
    },
    {
      id: 'visit',
      done: has('site_visit'),
      go: goButton(t.steps.visit.go, () => setTab('verification')),
    },
    {
      id: 'confirm',
      done: live.length > 0,
      go: goButton(t.steps.confirm.go, () => setFilter('hidden')),
    },
  ];
  const guideHidden = items.some((c) => c.action === 'guide');
  const notified = items.some((c) => c.action === 'notify');
  const stepsDone = steps.filter((s) => s.done).length;
  const remember = (action: 'guide' | 'notify', on: boolean) =>
    save(
      on
        ? [{ id: action, action, at: Date.now() }, ...items]
        : items.filter((c) => c.action !== action),
    );
  const showing = formatTotal(
    live.reduce((sum, row) => sum + row.monthly, 0),
    live.some((row) => row.partial),
    locale,
    t.from,
  );

  return (
    <Shell<Tab>
      data={props}
      role="host"
      memory={memory}
      active={tab}
      select={(id) => {
        setTab(id);
        setFilter('all');
      }}
      nav={[
        { id: 'listings', icon: Building2, label: t.listings },
        { id: 'verification', icon: ShieldCheck, label: t.verification },
      ]}
      action={<StartButton locale={locale} start={t.add} resume={props.resume} />}
      lede={tab === 'listings' ? t.pageLede : undefined}
    >
      {notice && (
        <p
          role={notice === 'saved' ? 'status' : 'alert'}
          className={cn(
            'sticky top-16 z-10 mb-4 flex min-h-11 items-center rounded-sm px-4 shadow-float max-md:py-2 md:top-[4.5rem]',
            notice === 'saved'
              ? 'bg-midnight text-on-midnight'
              : // Phones: a hairline keeps the notice apart from the blush card it slides over.
                'bg-accent-soft text-accent max-md:ring-1 max-md:ring-accent/25',
          )}
        >
          {notice === 'saved' ? t.updated : notice === 'conflict' ? t.conflict : t.actionFailed}
        </p>
      )}
      {tab === 'listings' && (
        <>
          {stepsDone < steps.length &&
            (guideHidden ? (
              <button
                type="button"
                onClick={() => remember('guide', false)}
                className="mb-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-tint-sky px-4 text-sm font-medium text-navy hover:bg-tint-mint"
              >
                {fill(t.guideShow, { n: number(stepsDone), total: number(steps.length) })}
              </button>
            ) : (
              <SetupGuide
                steps={steps}
                t={t}
                locale={locale}
                onHide={() => remember('guide', true)}
              />
            ))}
          <KpiRow
            label={t.summary}
            items={[
              {
                id: 'live',
                icon: Eye,
                label: t.kpiLive,
                value: number(live.length),
                hint: t.kpiLiveHint,
                tone: 'mint',
                selected: filter === 'live',
                onSelect: () => setFilter(filter === 'live' ? 'all' : 'live'),
              },
              {
                id: 'hidden',
                icon: EyeOff,
                label: t.kpiHidden,
                value: number(filtered('hidden').length),
                hint: t.kpiHiddenHint,
                tone: 'blush',
                selected: filter === 'hidden',
                onSelect: () => setFilter(filter === 'hidden' ? 'all' : 'hidden'),
              },
              {
                id: 'rent',
                icon: Wallet,
                label: t.kpiRent,
                value: showing,
                hint: t.kpiRentHint,
                tone: 'midnight',
              },
            ]}
          />
          <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_21rem]">
            <div className="min-w-0">
              {urgent && (
                <h2 className="mb-3 flex items-center gap-2 text-lg font-medium text-ink">
                  <span className="size-2 rounded-full bg-accent" aria-hidden="true" />
                  {t.needsYou}
                </h2>
              )}
              {urgent && (
                <section className="group mb-8 grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-3.5 overflow-hidden rounded-lg border border-accent/15 bg-linear-135 from-accent-soft to-tint-warm p-3.5 sm:grid-cols-[34%_1fr] sm:gap-0 sm:p-0">
                  <Cover
                    row={urgent}
                    large
                    className="aspect-[4/5] self-start sm:row-span-2 sm:aspect-auto sm:h-full sm:!rounded-none"
                  />
                  <div className="min-w-0 sm:px-5 sm:pt-5 md:px-7 md:pt-7">
                    <p className="inline-flex items-center gap-1.5 rounded-sm bg-surface px-2.5 py-1 text-xs font-medium text-accent sm:gap-2 sm:rounded-full sm:px-3 sm:text-sm">
                      <Clock3 size={16} aria-hidden="true" className="shrink-0" />
                      {t.expired}
                    </p>
                    <h2 className="mt-2.5 text-xl tracking-tight text-ink sm:mt-4 sm:text-2xl md:text-3xl">
                      {t.reminder}
                    </h2>
                    <p className="mt-1 text-sm font-medium text-navy sm:text-base">
                      {urgent.name} · <span className="tabular-nums">{urgent.amount}</span>
                    </p>
                    <p className="mt-2 text-sm text-ink">{t.explain}</p>
                  </div>
                  <div className="col-span-full mt-3.5 sm:col-span-1 sm:col-start-2 sm:mt-0 sm:px-5 sm:pt-5 sm:pb-5 md:px-7 md:pb-7">
                    {actions(urgent)}
                  </div>
                </section>
              )}
              <h2 className="mb-3 text-lg font-medium text-ink">{t.allPlaces}</h2>
              <Segmented
                label={t.listings}
                options={filters.map((id) => ({
                  id,
                  label: t[id],
                  count: number(filtered(id).length),
                }))}
                value={filter}
                onChange={setFilter}
              />
              {!list.length && (
                <p className="mt-4 rounded-md bg-subtle px-5 py-10 text-center text-muted">
                  {rows.length ? t.empty : t.noPlaces}
                </p>
              )}
              <div className="mt-4 grid gap-3">
                {list.map((row, i) => (
                  <UnitCard
                    index={i}
                    key={row.id}
                    row={row}
                    state={availability(row)}
                    draft={byId.get(row.id)?.review === 'draft'}
                    last={lastConfirmed(row)}
                    data={props}
                    actions={actions(row)}
                    preview={preview(row)}
                  />
                ))}
              </div>
            </div>
            <aside className="grid content-start gap-4">
              <ProCard t={t} notified={notified} onNotify={() => remember('notify', !notified)} />
              <section className="rounded-md border border-line p-5 max-xl:hidden">
                <h2 className="mb-3 font-medium text-navy">{t.checksPanel}</h2>
                <ul className="grid gap-4">
                  {rows.map((row) => {
                    const done = checksDone(row);
                    return (
                      <li key={row.id}>
                        <div className="flex items-baseline justify-between gap-2 text-sm">
                          <span className="truncate">{row.name}</span>
                          <span
                            className={cn(
                              'shrink-0 tabular-nums',
                              done === row.checks.length ? 'text-fresh-ink' : 'text-warn-ink',
                            )}
                          >
                            {fill(t.checksDone, {
                              n: number(done),
                              total: number(row.checks.length),
                            })}
                          </span>
                        </div>
                        <Meter
                          value={done / row.checks.length}
                          tone={done === row.checks.length ? 'bg-fresh-dot' : 'bg-warn-ink'}
                        />
                      </li>
                    );
                  })}
                </ul>
              </section>
            </aside>
          </div>
        </>
      )}
      {tab === 'verification' && (
        <div className="grid gap-4 lg:grid-cols-2">
          {[...rows]
            .sort(
              (a, b) => Number(availability(b) === 'review') - Number(availability(a) === 'review'),
            )
            .map((row) => {
              const done = checksDone(row);
              const state = availability(row);
              const count = (className: string) => (
                <span
                  className={cn(
                    'shrink-0 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap tabular-nums',
                    done === row.checks.length
                      ? 'bg-tint-mint text-fresh-ink'
                      : 'bg-warn-bg text-warn-ink',
                    className,
                  )}
                >
                  {fill(t.checksDone, {
                    n: number(done),
                    total: number(row.checks.length),
                  })}
                </span>
              );
              return (
                <article
                  key={row.id}
                  className="rounded-md border border-line bg-surface p-4 shadow-rest sm:p-5"
                >
                  <div className="mb-3 flex items-start gap-3">
                    <Cover row={row} className="h-16 w-20" />
                    <div className="min-w-0 flex-1">
                      <h2 className="font-medium">{row.name}</h2>
                      {/* Phones: the count joins the state chip under the name, so neither wraps. */}
                      <p className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span
                          className={cn(
                            'inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
                            stateChip[state],
                          )}
                        >
                          {t[state]}
                        </span>
                        {count('py-0.5 sm:hidden')}
                      </p>
                    </div>
                    {count('max-sm:hidden')}
                  </div>
                  <Checks row={row} pending={t.pending} />
                  <div className="mt-2">{preview(row)}</div>
                </article>
              );
            })}
        </div>
      )}
    </Shell>
  );
}

function UnitCard({
  index,
  row,
  state,
  draft,
  last,
  data: { t, locale, now },
  actions,
  preview,
}: {
  index: number;
  row: Unit;
  state: State;
  draft: boolean;
  last: number | null;
  data: WorkspaceProps;
  actions: ReactNode;
  preview: ReactNode;
}) {
  const timed = last !== null && (state === 'live' || state === 'hidden');
  const hoursLeft = last === null ? 0 : Math.max(0, Math.ceil((last + windowMs - now) / 3600000));
  const left =
    hoursLeft > 48
      ? fill(t.daysLeft, { n: formatNumber(Math.floor(hoursLeft / 24), locale) })
      : fill(t.hoursLeft, { n: formatNumber(hoursLeft, locale) });
  return (
    <article
      style={{ animationDelay: `${index * 50}ms` }}
      className="group grid grid-cols-[6.5rem_1fr] gap-x-4 gap-y-3 rounded-md border border-line bg-surface p-3 shadow-rest hover:border-line-strong motion-safe:animate-rise-in motion-safe:transition-transform motion-safe:hover:-translate-y-0.5 sm:grid-cols-[10rem_1fr] sm:p-4"
    >
      <Cover row={row} className="aspect-[5/4] sm:row-span-2 sm:aspect-auto sm:h-full" />
      <div className="min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
          <div className="min-w-0">
            <p
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium',
                stateChip[state],
              )}
            >
              <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
              {draft ? t.draft : t[state]}
            </p>
            <h2 className="mt-2 text-lg font-medium tracking-tight sm:text-xl">{row.name}</h2>
          </div>
          <p className="text-right max-sm:hidden">
            <span className="block text-xs text-muted">{t.month}</span>
            <span className="text-xl font-medium text-navy tabular-nums">{row.amount}</span>
          </p>
        </div>
        <div className="mt-0.5 flex flex-wrap items-center justify-between gap-x-3 sm:hidden">
          <p className="text-lg font-medium text-navy tabular-nums">{row.amount}</p>
          {preview}
        </div>
        {timed && (
          <div className="mt-3 max-w-md">
            <div className="flex flex-wrap justify-between gap-x-3 text-xs">
              <span className="text-muted">
                {t.last} · {formatShortDate(new Date(last), locale)}
              </span>
              <span className={state === 'live' ? 'text-fresh-ink' : 'font-medium text-accent'}>
                {state === 'live' ? left : t.overdue}
              </span>
            </div>
            <Meter
              value={state === 'live' ? hoursLeft / (windowMs / 3600000) : 1}
              tone={state === 'live' && hoursLeft > 48 ? 'bg-fresh-dot' : 'bg-accent'}
            />
          </div>
        )}
      </div>
      <div className="col-span-full flex flex-wrap items-center justify-between gap-x-4 gap-y-2 sm:col-span-1 sm:col-start-2">
        {actions}
        <span className="max-sm:hidden">{preview}</span>
      </div>
    </article>
  );
}

/** A thin progress bar; the fill scales, so only transform animates. */
function Meter({ value, tone }: { value: number; tone: string }) {
  return (
    <span aria-hidden="true" className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-subtle">
      <span
        className={cn(
          'block h-full origin-left rounded-full motion-safe:animate-grow motion-safe:transition-transform',
          tone,
        )}
        style={{ transform: `scaleX(${Math.min(1, Math.max(0.04, value))})` }}
      />
    </span>
  );
}
