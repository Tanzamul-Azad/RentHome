'use client';

import { useCallback, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Flag,
  History,
  ListChecks,
  Maximize2,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { formatNumber } from '@renthome/i18n/format';
import { cn } from '@renthome/ui/cn';
import { KpiRow } from './kpi';
import { ListingPhoto } from '@/features/listing/listing-photo';
import { Checks, Cover, primary, secondary, Shell, type Unit } from './shared';
import type { WorkspaceProps } from './workspace-page';
import { usePreview } from './use-preview';

type Props = WorkspaceProps & {
  reports: Record<string, string>;
  rentLabel: string;
  viewer: { expand: string; close: string; prev: string; next: string };
};
type Tab = 'queue' | 'reports' | 'history';
type Action = 'approve' | 'revise' | 'dismiss' | 'hide';
type Decision = { id: string; action: Action; reason: string; at: number };
function valid(d: unknown): d is Decision {
  return (
    !!d &&
    typeof d === 'object' &&
    'id' in d &&
    typeof d.id === 'string' &&
    'reason' in d &&
    typeof d.reason === 'string' &&
    'at' in d &&
    typeof d.at === 'number' &&
    Number.isFinite(new Date(d.at).getTime()) &&
    'action' in d &&
    (d.action === 'approve' ||
      d.action === 'revise' ||
      d.action === 'dismiss' ||
      d.action === 'hide')
  );
}
export function Reviewer(props: Props) {
  const { t, rows, reports } = props;
  const [tab, setTab] = useState<Tab>('queue');
  const [selected, select] = useState<string>();
  const [query, search] = useState('');
  const attachSearch = useCallback((node: HTMLInputElement | null) => {
    if (node) search(node.value);
  }, []);
  const [saved, setSaved] = useState<Decision>();
  const { items, save, memory } = usePreview('admin', valid);
  const listRef = useRef<HTMLDivElement>(null);
  const detailRef = useRef<HTMLDivElement>(null);
  const pending = rows.filter((row) => !items.some((d) => d.id === row.id));
  const queue = pending.filter((r) => !reports[r.id]);
  const flagged = pending.filter((r) => reports[r.id]);
  const candidates =
    tab === 'history'
      ? items.flatMap((d) => rows.filter((r) => r.id === d.id))
      : tab === 'reports'
        ? flagged
        : queue;
  const results = candidates.filter((r) =>
    [r.name, reports[r.id]]
      .join(' ')
      .normalize()
      .toLowerCase()
      .includes(query.trim().normalize().toLowerCase()),
  );
  const current = results.find((r) => r.id === selected) ?? results[0];
  const missingPermission = queue.filter(
    (r) => !r.checks.some((c) => c.kind === 'owner_permission' && c.date),
  );
  const number = (n: number) => formatNumber(n, props.locale);
  const switchTab = (id: Tab) => {
    setTab(id);
    search('');
    select(undefined);
    setSaved(undefined);
  };
  const decision = items.find((d) => d.id === current?.id);
  function close() {
    select(undefined);
    requestAnimationFrame(() => listRef.current?.focus());
  }
  function decide(d: Decision) {
    save([d, ...items]);
    setSaved(d);
    close();
  }
  return (
    <Shell<Tab>
      data={props}
      role="admin"
      demo
      active={tab}
      memory={memory}
      select={switchTab}
      nav={[
        { id: 'queue', icon: ListChecks, label: t.queue, count: queue.length },
        { id: 'reports', icon: Flag, label: t.reports, count: flagged.length },
        { id: 'history', icon: History, label: t.history, count: items.length },
      ]}
    >
      <KpiRow
        label={t.summary}
        items={[
          {
            id: 'queue',
            icon: ListChecks,
            label: t.kpiQueue,
            value: number(queue.length),
            hint: t.kpiQueueHint,
            tone: 'sky',
            selected: tab === 'queue',
            onSelect: () => switchTab('queue'),
          },
          {
            id: 'reports',
            icon: Flag,
            label: t.kpiReports,
            value: number(flagged.length),
            hint: t.kpiReportsHint,
            tone: 'blush',
            selected: tab === 'reports',
            onSelect: () => switchTab('reports'),
          },
          {
            id: 'decided',
            icon: History,
            label: t.kpiDecided,
            value: number(items.length),
            hint: t.kpiDecidedHint,
            tone: 'mint',
            selected: tab === 'history',
            onSelect: () => switchTab('history'),
          },
          {
            id: 'blocked',
            icon: ShieldAlert,
            label: t.kpiBlocked,
            value: number(missingPermission.length),
            hint: t.kpiBlockedHint,
            tone: 'amber',
          },
        ]}
      />
      {saved && (
        <p role="status" className="mb-4 rounded-sm bg-tint-mint p-3 text-fresh-ink">
          {t.saved} · {rows.find((r) => r.id === saved.id)?.name}
        </p>
      )}
      <div className="grid items-start gap-6 md:grid-cols-[minmax(15rem,32%)_1fr] xl:gap-8">
        <div
          tabIndex={-1}
          ref={listRef}
          className={selected && current ? 'hidden outline-none md:block' : 'outline-none'}
        >
          <div className="mb-3 flex items-center gap-2 rounded-full border border-line-strong bg-surface px-4 shadow-rest focus-within:border-navy">
            <Search size={18} aria-hidden="true" className="shrink-0 text-muted" />
            <input
              ref={attachSearch}
              aria-label={t.search}
              className="min-h-12 w-full min-w-0 text-base outline-none placeholder:text-muted"
              placeholder={t.search}
              value={query}
              onChange={(e) => {
                search(e.target.value);
                select(undefined);
              }}
            />
            {query && (
              <button
                type="button"
                aria-label={t.clear}
                className="grid size-11 shrink-0 place-items-center"
                onClick={() => search('')}
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>
          {!results.length && (
            <p role="status" className="py-6 text-muted">
              {query ? t.noMatches : tab === 'history' ? t.noHistory : t.noCases}
            </p>
          )}
          <div className="grid gap-2">
            {results.map((row) => {
              const record = items.find((d) => d.id === row.id);
              const report = reports[row.id];
              return (
                <button
                  type="button"
                  key={row.id}
                  aria-current={row === current ? 'true' : undefined}
                  onClick={() => {
                    select(row.id);
                    setSaved(undefined);
                    requestAnimationFrame(() => detailRef.current?.focus());
                  }}
                  className="group flex w-full items-center gap-3 rounded-md border border-line bg-surface p-3 text-left shadow-rest hover:border-line-strong md:aria-current:border-navy md:aria-current:bg-tint-sky"
                >
                  <Cover row={row} className="size-16 md:size-12 xl:size-16" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{row.name}</span>
                    <span
                      className={cn(
                        'mt-1.5 inline-flex max-w-full rounded-full px-2.5 py-0.5 text-xs font-medium',
                        record
                          ? 'bg-tint-mint text-fresh-ink'
                          : report
                            ? 'bg-accent-soft text-accent'
                            : 'bg-subtle text-navy tabular-nums',
                      )}
                    >
                      <span className="truncate">
                        {record ? t.outcome[record.action] : (report ?? row.amount)}
                      </span>
                    </span>
                  </span>
                  <ChevronRight size={16} aria-hidden="true" className="text-muted" />
                </button>
              );
            })}
          </div>
        </div>
        {current && (
          <div
            ref={detailRef}
            tabIndex={-1}
            className={`min-w-0 outline-none ${selected ? '' : 'hidden md:block'}`}
          >
            <button
              type="button"
              className="mb-3 flex min-h-11 items-center gap-2 text-navy md:hidden"
              onClick={close}
            >
              <ArrowLeft size={17} aria-hidden="true" />
              {t.back}
            </button>
            <Evidence
              key={current.id}
              row={current}
              data={props}
              decision={decision}
              decide={decide}
            />
          </div>
        )}
      </div>
    </Shell>
  );
}

function Evidence({
  row,
  data: { locale, t, reports, rentLabel, viewer },
  decision,
  decide,
}: {
  row: Unit;
  data: Props;
  decision: Decision | undefined;
  decide: (d: Decision) => void;
}) {
  const [index, show] = useState(0);
  const [reason, write] = useState('');
  const [error, setError] = useState(false);
  const note = useRef<HTMLTextAreaElement>(null);
  const full = useRef<HTMLDialogElement>(null);
  const move = (offset: number) =>
    show((i) => (i + offset + row.photos.length) % row.photos.length);
  const photo = row.photos[index];
  const report = reports[row.id];
  const blocked = !report && !row.checks.some((c) => c.kind === 'owner_permission' && c.date);
  function submit(action: Action) {
    if (action !== 'approve' && !reason.trim()) {
      setError(true);
      note.current?.focus();
      return;
    }
    decide({ action, id: row.id, reason: reason.trim(), at: Date.now() });
  }
  return (
    <article className="rounded-lg border border-line bg-surface p-4 shadow-rest motion-safe:animate-fade-in sm:p-6">
      <header className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-2xl tracking-tight lg:text-3xl">{row.name}</h2>
          <p className="mt-1 text-sm text-muted">
            {rentLabel} · {row.rent}
          </p>
        </div>
        <div className="sm:text-right">
          <p className="text-2xl font-medium text-navy tabular-nums">{row.amount}</p>
          <p className="text-sm text-muted">{t.month}</p>
        </div>
      </header>
      {report && (
        <p className="mb-3 rounded-sm bg-accent-soft p-3 font-medium text-accent">
          {t.report} · {report}
        </p>
      )}
      {photo && (
        <figure className="relative h-48 overflow-hidden rounded-md bg-tint-plaster xl:h-60">
          <ListingPhoto
            priority
            src={photo.url}
            alt={photo.alt}
            unavailable={t.unavailable}
            sizes="(max-width:768px) 100vw, 54vw"
          />
          <figcaption className="absolute bottom-3 left-3 rounded-xs bg-midnight px-3 py-1 text-sm text-on-midnight">
            {photo.alt} · {formatNumber(index + 1, locale)} /{' '}
            {formatNumber(row.photos.length, locale)}
          </figcaption>
          <button
            type="button"
            className="absolute inset-0 flex items-end justify-end p-2"
            aria-label={viewer.expand}
            aria-haspopup="dialog"
            onClick={() => full.current?.showModal()}
          >
            <span className="grid size-11 place-items-center rounded-full bg-midnight/85 text-on-midnight">
              <Maximize2 aria-hidden="true" size={18} />
            </span>
          </button>
          <dialog
            ref={full}
            aria-label={viewer.expand}
            className="photo-viewer fixed inset-0 m-auto h-dvh max-h-none w-screen max-w-none bg-midnight text-on-midnight backdrop:bg-midnight"
            onKeyDown={(event) => {
              if (event.key === 'ArrowLeft') move(-1);
              if (event.key === 'ArrowRight') move(1);
            }}
          >
            <div className="flex h-full flex-col p-3 sm:p-5">
              <div className="flex items-center justify-between gap-3">
                <p aria-live="polite">
                  {photo.alt} · {photo.label}
                </p>
                <button
                  type="button"
                  className="grid size-11 place-items-center"
                  aria-label={viewer.close}
                  onClick={() => full.current?.close()}
                >
                  <X aria-hidden="true" />
                </button>
              </div>
              <div className="relative flex-1">
                {/* Full frame preserves edges that may be cropped in the queue. */}
                <ListingPhoto
                  src={photo.url}
                  alt={photo.alt}
                  unavailable={t.unavailable}
                  sizes="100vw"
                  className="object-contain"
                />
              </div>
              <div className="flex justify-center gap-5 py-2">
                <button
                  type="button"
                  aria-label={viewer.prev}
                  onClick={() => move(-1)}
                  className="grid size-11 place-items-center rounded-full bg-midnight-2"
                >
                  <ChevronLeft aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={viewer.next}
                  onClick={() => move(1)}
                  className="grid size-11 place-items-center rounded-full bg-midnight-2"
                >
                  <ChevronRight aria-hidden="true" />
                </button>
              </div>
            </div>
          </dialog>
        </figure>
      )}
      <div className="mt-2 mb-5 flex flex-wrap gap-2">
        {row.photos.map((p, i) => (
          <button
            type="button"
            key={p.url}
            className="relative h-12 w-16 overflow-hidden rounded-xs aria-pressed:ring-2 aria-pressed:ring-navy aria-pressed:ring-offset-2"
            aria-label={p.label}
            aria-pressed={i === index}
            onClick={() => show(i)}
          >
            <ListingPhoto src={p.url} alt="" unavailable="" sizes="64px" />
          </button>
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-2 xl:gap-8">
        <section>
          <h3 className="mb-1 font-medium text-navy">{t.details}</h3>
          <Checks row={row} pending={t.pending} />
        </section>
        {decision ? (
          <div className="rounded-md bg-tint-mint p-4 sm:p-5">
            <h3 className="font-medium text-fresh-ink">{t.outcome[decision.action]}</h3>
            <p className="mt-1 text-sm text-muted">
              {new Intl.DateTimeFormat(locale, {
                dateStyle: 'medium',
                timeStyle: 'short',
                timeZone: 'Asia/Dhaka',
              }).format(decision.at)}
            </p>
            <p className="mt-3 wrap-anywhere whitespace-pre-wrap">{decision.reason}</p>
          </div>
        ) : (
          <div className="rounded-md bg-tint-sky p-4 sm:p-5">
            <h3 className="mb-3 font-medium text-navy">{t.decision}</h3>
            {blocked && (
              <p className="mb-3 rounded-sm bg-warn-bg p-3 text-sm text-warn-ink">{t.blocked}</p>
            )}
            <label htmlFor="reason" className="block font-medium">
              {report ? t.reportReason : t.reason}
            </label>
            <textarea
              id="reason"
              ref={note}
              maxLength={400}
              rows={2}
              className="mt-2 block w-full rounded-sm border border-line-strong bg-surface p-3"
              aria-invalid={error}
              aria-describedby={error ? 'hint reason-error' : 'hint'}
              value={reason}
              onChange={(e) => {
                write(e.target.value);
                setError(false);
              }}
            />
            <p id="hint" className="my-2 text-sm text-muted">
              {t.noPrivate}
            </p>
            {error && (
              <p id="reason-error" role="alert" className="mb-2 text-sm text-accent">
                {t.required}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={blocked}
                className={cn(primary, 'max-sm:flex-1')}
                onClick={() => submit(report ? 'dismiss' : 'approve')}
              >
                {report ? t.dismiss : t.approve}
              </button>
              <button
                type="button"
                className={cn(secondary, 'max-sm:flex-1')}
                onClick={() => submit(report ? 'hide' : 'revise')}
              >
                {report ? t.hide : t.revise}
              </button>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
