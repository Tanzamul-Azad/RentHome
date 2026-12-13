'use client';

import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import {
  ArrowUpRight,
  Building2,
  Clock3,
  Eye,
  EyeOff,
  MessageSquare,
  MessagesSquare,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { fill, formatNumber, formatShortDate } from '@renthome/i18n/format';
import { cn } from '@renthome/ui/cn';
import { StartButton } from '@/features/list/start-button';
import { formatTotal } from '@/features/listing/format-total';
import { KpiRow } from './kpi';
import { ProCard } from './pro-card';
import { SetupGuide, type Step } from './setup-guide';
import { Checks, Cover, Segmented, Shell, primary, secondary, type Unit } from './shared';
import type { WorkspaceProps } from './workspace-page';
import { usePreview } from './use-preview';

const filters = ['all', 'live', 'hidden', 'review', 'rented'] as const;
type Filter = (typeof filters)[number];
type State = Exclude<Filter, 'all'>;
type Tab = 'listings' | 'enquiries' | 'verification';
// 'guide' hides the setup guide and 'notify' asks to hear about Owner Pro; both stay on this device.
type Change = { id: string; action: 'live' | 'rented' | 'done' | 'guide' | 'notify'; at: number };
const actionsKept = ['live', 'rented', 'done', 'guide', 'notify'];
function valid(c: unknown): c is Change {
  return (
    !!c &&
    typeof c === 'object' &&
    'id' in c &&
    typeof c.id === 'string' &&
    'action' in c &&
    typeof c.action === 'string' &&
    actionsKept.includes(c.action) &&
    'at' in c &&
    typeof c.at === 'number' &&
    Number.isFinite(new Date(c.at).getTime())
  );
}
// The preview uses a 48-hour window, independent of review status.
const windowMs = 48 * 3600000;
const stateChip: Record<State, string> = {
  live: 'bg-tint-mint text-fresh-ink',
  hidden: 'bg-accent-soft text-accent',
  review: 'bg-tint-sky text-navy',
  rented: 'bg-subtle text-muted',
};
const checksDone = (row: Unit) => row.checks.filter((c) => c.date).length;

export function Owner(props: WorkspaceProps & { resume: string }) {
  const { t, rows, locale, now } = props;
  const [tab, setTab] = useState<Tab>('listings');
  const [filter, setFilter] = useState<Filter>('all');
  const [undo, setUndo] = useState<Change>();
  const { items, save, memory } = usePreview('host', valid);
  const number = (n: number) => formatNumber(n, locale);
  const questions: Record<string, string> = { 's-101': t.question1, 's-106': t.question2 };
  const enquiries = rows.filter(
    (row) => questions[row.id] && !items.some((c) => c.id === row.id && c.action === 'done'),
  );
  function availability(row: Unit): State {
    const change = items.find(
      (c) => c.id === row.id && (c.action === 'live' || c.action === 'rented'),
    );
    const at = change?.at ?? Date.parse(row.confirmedAt);
    if (row.id === 's-105') return 'review';
    if (change?.action === 'rented' || (!change && row.id === 's-104')) return 'rented';
    return now - at >= windowMs ? 'hidden' : 'live';
  }
  const lastConfirmed = (row: Unit) =>
    items.find((c) => c.id === row.id && c.action === 'live')?.at ?? Date.parse(row.confirmedAt);
  function update(id: string, action: Change['action']) {
    const edit = { id, action, at: new Date().getTime() };
    save([edit, ...items].slice(0, 100));
    setUndo(edit);
  }
  function actions(row: Unit) {
    const state = availability(row);
    if (state === 'review')
      return (
        <button type="button" className={secondary} onClick={() => setTab('verification')}>
          {t.details}
        </button>
      );
    return (
      <div className="flex flex-wrap gap-2">
        <button type="button" className={primary} onClick={() => update(row.id, 'live')}>
          {state === 'rented' ? t.reopen : t.confirm}
        </button>
        {state !== 'rented' && (
          <button type="button" className={secondary} onClick={() => update(row.id, 'rented')}>
            {t.rent}
          </button>
        )}
      </div>
    );
  }
  function preview(row: Unit) {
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
    {
      id: 'reply',
      done: enquiries.length === 0,
      go: goButton(t.steps.reply.go, () => setTab('enquiries')),
    },
  ];
  const guideHidden = items.some((c) => c.action === 'guide');
  const notified = items.some((c) => c.action === 'notify');
  const stepsDone = steps.filter((s) => s.done).length;
  const remember = (action: 'guide' | 'notify', on: boolean) =>
    save(
      on
        ? [{ id: action, action, at: new Date().getTime() }, ...items]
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
        { id: 'enquiries', icon: MessageSquare, label: t.enquiries, count: enquiries.length },
        { id: 'verification', icon: ShieldCheck, label: t.verification },
      ]}
      action={<StartButton locale={locale} start={t.add} resume={props.resume} />}
      lede={tab === 'listings' ? t.pageLede : undefined}
    >
      {undo && items[0]?.at === undo.at && (
        <div
          role="status"
          className="sticky top-16 z-10 mb-4 md:top-[4.5rem] flex items-center justify-between rounded-sm bg-midnight px-4 text-on-midnight shadow-float"
        >
          {undo.action === 'done' ? t.handled : t.updated}
          <button
            type="button"
            className="min-h-11 px-3 underline"
            onClick={() => {
              save(items.slice(1));
              setUndo(undefined);
            }}
          >
            {t.undo}
          </button>
        </div>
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
                id: 'questions',
                icon: MessagesSquare,
                label: t.kpiQuestions,
                value: number(enquiries.length),
                hint: t.kpiQuestionsHint,
                tone: 'sky',
                onSelect: () => setTab('enquiries'),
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
                  {t.empty}
                </p>
              )}
              <div className="mt-4 grid gap-3">
                {list.map((row, i) => (
                  <UnitCard
                    index={i}
                    key={row.id}
                    row={row}
                    state={availability(row)}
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
              <section className="rounded-md bg-tint-sky p-5 max-xl:hidden">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h2 className="font-medium text-navy">{t.questionsPanel}</h2>
                  <button
                    type="button"
                    className="min-h-11 text-sm font-medium text-navy underline underline-offset-4"
                    onClick={() => setTab('enquiries')}
                  >
                    {t.seeAll}
                  </button>
                </div>
                {!enquiries.length && <p className="text-sm text-navy">{t.caughtUp}</p>}
                <ul className="grid gap-3">
                  {enquiries.map((row) => (
                    <li key={row.id} className="rounded-sm bg-surface p-3 shadow-rest">
                      <p className="text-xs text-muted">{row.name}</p>
                      <p className="mt-1 text-sm text-ink">{questions[row.id]}</p>
                    </li>
                  ))}
                </ul>
              </section>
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
      {tab === 'enquiries' &&
        (!enquiries.length ? (
          <p className="rounded-md bg-tint-mint px-5 py-10 text-center text-fresh-ink">
            {t.caughtUp}
          </p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {enquiries.map((row) => (
              <article
                className="flex flex-col gap-4 rounded-md border border-line bg-surface p-4 shadow-rest sm:p-5"
                key={row.id}
              >
                <div className="flex items-center gap-3">
                  <Cover row={row} className="size-14" />
                  <div className="min-w-0">
                    <h2 className="font-medium">{row.name}</h2>
                    <p className="text-sm text-muted tabular-nums">{row.amount}</p>
                  </div>
                </div>
                <p className="rounded-lg rounded-tl-xs bg-tint-sky p-4 text-lg text-ink">
                  {questions[row.id]}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {preview(row)}
                  <button
                    type="button"
                    className={secondary}
                    onClick={() => update(row.id, 'done')}
                  >
                    {t.done}
                  </button>
                </div>
              </article>
            ))}
          </div>
        ))}
      {tab === 'verification' && (
        <div className="grid gap-4 lg:grid-cols-2">
          {[...rows]
            .sort((a, b) => Number(b.id === 's-105') - Number(a.id === 's-105'))
            .map((row) => {
              const done = checksDone(row);
              const state = availability(row);
              return (
                <article
                  key={row.id}
                  className="rounded-md border border-line bg-surface p-4 shadow-rest sm:p-5"
                >
                  <div className="mb-3 flex items-start gap-3">
                    <Cover row={row} className="h-16 w-20" />
                    <div className="min-w-0 flex-1">
                      <h2 className="font-medium">{row.name}</h2>
                      <p
                        className={cn(
                          'mt-1 inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium',
                          stateChip[state],
                        )}
                      >
                        {t[state]}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'shrink-0 rounded-full px-2.5 py-1 text-xs font-medium tabular-nums',
                        done === row.checks.length
                          ? 'bg-tint-mint text-fresh-ink'
                          : 'bg-warn-bg text-warn-ink',
                      )}
                    >
                      {fill(t.checksDone, {
                        n: number(done),
                        total: number(row.checks.length),
                      })}
                    </span>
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
  last,
  data: { t, locale, now },
  actions,
  preview,
}: {
  index: number;
  row: Unit;
  state: State;
  last: number;
  data: WorkspaceProps;
  actions: ReactNode;
  preview: ReactNode;
}) {
  const timed = state === 'live' || state === 'hidden';
  const hoursLeft = Math.max(0, Math.ceil((last + windowMs - now) / 3600000));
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
              {t[state]}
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
                {state === 'live'
                  ? fill(t.hoursLeft, { n: formatNumber(hoursLeft, locale) })
                  : t.overdue}
              </span>
            </div>
            <Meter
              value={state === 'live' ? hoursLeft / 48 : 1}
              tone={state === 'live' && hoursLeft > 12 ? 'bg-fresh-dot' : 'bg-accent'}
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
