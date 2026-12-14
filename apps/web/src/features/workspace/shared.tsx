import { Check, ImageOff, Minus, type LucideIcon } from 'lucide-react';
import { formatNumber } from '@renthome/i18n/format';
import type { ReactNode } from 'react';
import { ListingPhoto } from '@/features/listing/listing-photo';
import type { WorkspaceProps } from './workspace-page';

import type { Unit } from './unit';

export type { Unit };
export const primary =
  'inline-flex min-h-11 items-center justify-center rounded-sm bg-navy px-4 text-sm font-medium text-canvas hover:bg-ink disabled:opacity-50';
export const secondary =
  'inline-flex min-h-11 items-center justify-center rounded-sm border border-line-strong bg-surface px-4 text-sm font-medium text-navy hover:border-navy';
export function Shell<K extends string>({
  data: { locale, t, skyline, header },
  role,
  nav,
  active,
  select,
  action,
  children,
  memory,
  lede,
  aside,
  demo = false,
}: {
  data: WorkspaceProps;
  role: 'host' | 'admin';
  nav: { id: K; icon: LucideIcon; label: string; count?: number }[];
  active: K;
  select: (tab: K) => void;
  action?: ReactNode;
  children: ReactNode;
  memory: boolean;
  /** One line under the title saying what this page is for. */
  lede?: string | undefined;
  /** Extra content in the sidebar on wide screens, under the sections. */
  aside?: ReactNode;
  /** Marks a page that still shows sample places. */
  demo?: boolean;
}) {
  const title = role === 'host' ? t.owner : t.admin;
  return (
    <div className="min-h-dvh">
      <a
        className="sr-only focus:not-sr-only focus:fixed focus:top-1 focus:z-50 focus:bg-surface focus:p-4"
        href="#main"
      >
        {t.skip}
      </a>
      {header}
      <div className="lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[16.5rem_minmax(0,1fr)]">
        <aside className="bg-midnight text-on-midnight lg:sticky lg:top-16 lg:flex lg:h-[calc(100dvh-4rem)] lg:flex-col lg:overflow-y-auto">
          <p className="mx-6 mt-8 mb-3 hidden text-sm text-on-midnight-muted lg:block">{title}</p>
          <nav
            aria-label={title}
            className={`grid ${nav.length === 2 ? 'grid-cols-2' : 'grid-cols-3'} gap-1 px-2 pb-3 max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-20 max-md:bg-midnight max-md:pt-2 max-md:pb-[max(0.5rem,env(safe-area-inset-bottom))] max-md:shadow-float lg:grid-cols-1 lg:gap-2 lg:px-4`}
          >
            {nav.map(({ id, icon: Icon, label, count }) => (
              <button
                type="button"
                key={id}
                aria-current={id === active ? 'page' : undefined}
                className="flex min-h-12 items-center justify-center gap-x-2 rounded-sm px-1 py-2 text-sm hover:bg-midnight-2 aria-[current=page]:bg-canvas aria-[current=page]:text-ink max-md:flex-col max-md:gap-y-0.5 max-md:py-1.5 max-md:text-[0.8125rem] lg:justify-start lg:gap-3 lg:px-3 lg:text-base"
                onClick={() => select(id)}
              >
                <Icon aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.6} />
                <span className="inline-flex items-baseline gap-1.5 lg:contents">
                  {label}
                  {!!count && (
                    <span className="tabular-nums lg:ml-auto lg:text-sm">
                      {formatNumber(count, locale)}
                    </span>
                  )}
                </span>
              </button>
            ))}
          </nav>
          {aside && <div className="mx-4 mt-6 hidden lg:block">{aside}</div>}
          <div className="mt-auto hidden overflow-hidden pt-10 lg:block">
            <div className="-ml-10 w-[185%]">{skyline}</div>
          </div>
        </aside>
        <main
          id="main"
          className="mx-auto w-full min-w-0 max-w-[1330px] px-4 pt-6 pb-28 sm:px-8 md:pb-16 lg:pt-10 xl:px-14"
        >
          {/* Phones: the action sits beside the title so the page starts sooner; from md it closes the head. */}
          <header className="mb-6 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 sm:mb-8 md:gap-x-6">
            <p className="col-span-full mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
              <span className="font-medium text-navy">{title}</span>
              {demo && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="rounded-full bg-tint-plaster px-2 py-0.5 text-xs font-medium text-navy">
                    {t.demo}
                  </span>
                  <span>{t.notice}</span>
                </>
              )}
            </p>
            <h1 className="min-w-0 text-3xl tracking-tight sm:text-4xl lg:text-5xl">
              {nav.find((n) => n.id === active)?.label}
            </h1>
            {action && (
              <div className="col-start-2 row-start-2 md:row-span-2 md:self-end">{action}</div>
            )}
            {lede && (
              <p className="col-span-full mt-2 max-w-[60ch] text-muted md:col-span-1">{lede}</p>
            )}
          </header>
          {memory && (
            <p role="alert" className="mb-4 rounded-sm bg-warn-bg p-3 text-warn-ink">
              {t.memory}
            </p>
          )}
          <div key={active} className="motion-safe:animate-fade-in">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

/** A pill of mutually exclusive views, each with its count. */
export function Segmented<K extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { id: K; label: string; count: string }[];
  value: K;
  onChange: (id: K) => void;
}) {
  return (
    // Phones: the pill runs past the screen edge and scrolls, so the cut-off option shows there is more.
    <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
      <div role="group" aria-label={label} className="flex w-max gap-1 rounded-full bg-subtle p-1">
        {options.map((option) => (
          <button
            type="button"
            key={option.id}
            aria-pressed={value === option.id}
            onClick={() => onChange(option.id)}
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium text-muted hover:text-ink aria-pressed:bg-surface aria-pressed:text-ink aria-pressed:shadow-sm aria-pressed:shadow-ink/12"
          >
            {option.label}
            <span className="text-xs text-muted tabular-nums">{option.count}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function Cover({
  row,
  className,
  large = false,
}: {
  row: Unit;
  className: string;
  large?: boolean;
}) {
  const cover = row.photos[0];
  return (
    <span
      className={`relative block shrink-0 overflow-hidden rounded-sm bg-tint-plaster ${className}`}
    >
      {!cover && (
        // A place without photos yet, so it never reads as still loading.
        <span className="grid h-full min-h-12 place-items-center text-muted">
          <ImageOff size={20} strokeWidth={1.5} aria-hidden="true" />
        </span>
      )}
      {cover && (
        <ListingPhoto
          src={cover.url}
          alt=""
          unavailable=""
          sizes={large ? '(max-width: 640px) 100vw, 420px' : '144px'}
          className="motion-safe:transition-transform motion-safe:duration-300 group-hover:scale-105"
        />
      )}
    </span>
  );
}

export function Checks({ row, pending }: { row: Unit; pending: string }) {
  return (
    <dl className="divide-y divide-line text-sm">
      {row.checks.map((c) => (
        <div key={c.kind} className="flex min-h-11 items-center justify-between gap-2 py-1">
          <dt className="flex items-center gap-2">
            {c.date ? (
              <Check size={17} aria-hidden="true" className="text-fresh-ink" />
            ) : (
              <Minus size={17} aria-hidden="true" className="text-muted" />
            )}
            {c.label}
          </dt>
          <dd className={c.date ? 'text-navy' : 'text-warn-ink'}>{c.date ?? pending}</dd>
        </div>
      ))}
    </dl>
  );
}
