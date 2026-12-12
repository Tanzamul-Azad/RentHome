'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowUpRight, Building2, MessageSquare, ShieldCheck, Clock3 } from 'lucide-react';
import { formatNumber, formatShortDate } from '@renthome/i18n/format';
import { StartButton } from '@/features/list/start-button';
import { Checks, Cover, Shell, primary, secondary, type Unit } from './shared';
import type { WorkspaceProps } from './workspace-page';
import { usePreview } from './use-preview';

const filters = ['all', 'live', 'hidden', 'review', 'rented'] as const;
type Filter = (typeof filters)[number];
type Tab = 'listings' | 'enquiries' | 'verification';
type Change = { id: string; action: 'live' | 'rented' | 'done'; at: number };
function valid(c: unknown): c is Change {
  return (
    !!c &&
    typeof c === 'object' &&
    'id' in c &&
    typeof c.id === 'string' &&
    'action' in c &&
    (c.action === 'live' || c.action === 'rented' || c.action === 'done') &&
    'at' in c &&
    typeof c.at === 'number' &&
    Number.isFinite(new Date(c.at).getTime())
  );
}
// The preview uses a 48-hour window, independent of review status.
const windowMs = 48 * 3600000;
export function Owner(props: WorkspaceProps & { resume: string }) {
  const { t, rows, locale, now } = props;
  const [tab, setTab] = useState<Tab>('listings');
  const [filter, setFilter] = useState<Filter>('all');
  const [undo, setUndo] = useState<Change>();
  const { items, save, memory } = usePreview('host', valid);
  const questions: Record<string, string> = { 's-101': t.question1, 's-106': t.question2 };
  const enquiries = rows.filter(
    (row) => questions[row.id] && !items.some((c) => c.id === row.id && c.action === 'done'),
  );
  function availability(row: Unit) {
    const change = items.find((c) => c.id === row.id && c.action !== 'done');
    const at = change?.at ?? Date.parse(row.confirmedAt);
    if (row.id === 's-105') return 'review';
    if (change?.action === 'rented' || (!change && row.id === 's-104')) return 'rented';
    return now - at >= windowMs ? 'hidden' : 'live';
  }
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
        className="inline-flex min-h-11 items-center gap-1 text-sm text-navy underline underline-offset-4"
        href={`/${locale}/listing/${row.id}`}
      >
        {t.preview}
        <ArrowUpRight size={16} aria-hidden="true" />
      </Link>
    );
  }
  const filtered = (key: Filter) => rows.filter((r) => key === 'all' || availability(r) === key);
  const urgent = filter === 'all' ? filtered('hidden')[0] : undefined;
  const list = filtered(filter).filter((r) => urgent !== r);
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
    >
      {undo && items[0]?.at === undo.at && (
        <div
          role="status"
          className="sticky top-2 z-10 mb-4 flex items-center justify-between rounded-sm bg-tint-mint px-4 text-navy shadow-rest"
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
          {urgent && (
            <section className="group mb-6 grid overflow-hidden rounded-lg bg-tint-sky sm:grid-cols-[32%_1fr]">
              <Cover row={urgent} large className="h-40 !rounded-none sm:h-full" />
              <div className="p-5 md:p-7">
                <p className="flex items-center gap-2 text-sm font-medium text-accent">
                  <Clock3 size={16} aria-hidden="true" />
                  {t.expired}
                </p>
                <h2 className="mt-3 text-2xl tracking-tight md:text-3xl">{t.reminder}</h2>
                <p className="mt-1 font-medium">
                  {urgent.name} · {urgent.amount}
                </p>
                <p className="mt-2 mb-4 text-sm text-navy">{t.explain}</p>
                {actions(urgent)}
              </div>
            </section>
          )}
          <div className="flex justify-between gap-2 overflow-x-auto border-b border-line-strong sm:justify-start sm:gap-x-7">
            {filters.map((id) => (
              <button
                type="button"
                aria-pressed={filter === id}
                key={id}
                className="flex min-h-14 shrink-0 flex-col-reverse items-center justify-center gap-1 border-b-2 sm:flex-row sm:gap-1.5 border-transparent text-sm text-muted hover:text-navy aria-pressed:border-accent aria-pressed:font-medium aria-pressed:text-accent sm:text-base"
                onClick={() => setFilter(id)}
              >
                {t[id]}{' '}
                <span className="text-sm tabular-nums">
                  {formatNumber(filtered(id).length, locale)}
                </span>
              </button>
            ))}
          </div>
          {!list.length && <p className="py-12 text-muted">{t.empty}</p>}
          {list.map((row) => {
            const state = availability(row);
            const last =
              items.find((c) => c.id === row.id && c.action === 'live')?.at ??
              Date.parse(row.confirmedAt);
            return (
              <article
                key={row.id}
                className="group grid grid-cols-[26%_1fr] items-center gap-x-4 gap-y-3 border-b border-line-strong py-5 sm:grid-cols-[8rem_1fr_auto] xl:grid-cols-[8rem_1fr_10rem_auto]"
              >
                <Cover row={row} className="aspect-[5/4]" />
                <div>
                  <p
                    className={`mb-1 inline-flex items-center gap-2 text-sm font-medium ${state === 'live' ? 'text-fresh-ink' : state === 'hidden' ? 'text-accent' : 'text-navy'}`}
                  >
                    <span className="size-1.5 rounded-full bg-current" />
                    {t[state]}
                  </p>
                  <h2 className="text-lg font-medium tracking-tight sm:text-xl">{row.name}</h2>
                  {(state === 'live' || state === 'hidden') && (
                    <p className="mt-1 text-sm text-muted">
                      {t.last} · {formatShortDate(new Date(last), locale)}
                      {state === 'live' && (
                        <span className="block">
                          {t.next} · {formatShortDate(new Date(last + windowMs), locale)}
                        </span>
                      )}
                    </p>
                  )}
                </div>
                <div className="col-span-2 flex items-center justify-between gap-2 sm:col-span-1 sm:block">
                  <p className="text-sm text-muted">{t.month}</p>
                  <p className="text-lg font-medium tabular-nums">{row.amount}</p>
                </div>
                <div className="col-span-full flex flex-wrap items-center gap-x-4 sm:justify-end xl:col-span-1 xl:w-64 xl:justify-start">
                  {actions(row)}
                  {preview(row)}
                </div>
              </article>
            );
          })}
        </>
      )}
      {tab === 'enquiries' &&
        (!enquiries.length ? (
          <p>{t.caughtUp}</p>
        ) : (
          enquiries.map((row) => (
            <article
              className="flex flex-wrap items-center gap-4 border-t border-line-strong py-6"
              key={row.id}
            >
              <Cover row={row} className="h-20 w-24" />
              <div className="min-w-48 flex-1">
                <h2 className="text-sm text-muted">{row.name}</h2>
                <p className="mt-2 text-lg">{questions[row.id]}</p>
              </div>
              <button type="button" className={secondary} onClick={() => update(row.id, 'done')}>
                {t.done}
              </button>
            </article>
          ))
        ))}
      {tab === 'verification' &&
        [...rows]
          .sort((a, b) => Number(b.id === 's-105') - Number(a.id === 's-105'))
          .map((row) => (
            <article
              key={row.id}
              className="grid gap-4 border-t border-line-strong py-6 md:grid-cols-2"
            >
              <div className="flex items-start gap-4">
                <Cover row={row} className="h-20 w-24" />
                <div>
                  <h2 className="text-lg font-medium">{row.name}</h2>
                  <p className="text-sm text-muted">{t[availability(row)]}</p>
                  {preview(row)}
                </div>
              </div>
              <Checks row={row} pending={t.pending} />
            </article>
          ))}
    </Shell>
  );
}
