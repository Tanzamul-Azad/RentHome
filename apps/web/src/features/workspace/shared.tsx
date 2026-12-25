'use client';

import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import {
  Check,
  ImageOff,
  Minus,
  PanelLeftClose,
  PanelLeftOpen,
  type LucideIcon,
} from 'lucide-react';
import { formatNumber } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import { cn } from '@renthome/ui/cn';
import { ListingPhoto } from '@/features/listing/listing-photo';
import { rememberPanel } from '@/lib/panels';
import { smoothly } from '@/lib/smoothly';
import type { Unit } from './unit';
import type { WorkspaceProps } from './workspace-page';

export type { Unit };
export const primary =
  'inline-flex min-h-11 items-center justify-center rounded-sm bg-navy px-4 text-sm font-medium whitespace-nowrap text-canvas hover:bg-ink disabled:opacity-50';
export const secondary =
  'inline-flex min-h-11 items-center justify-center rounded-sm border border-line-strong bg-surface px-4 text-sm font-medium text-navy hover:border-navy';
/** Phones and tablets: wrapped Bangla needs its own line height, which text-sm and text-xs replace. */
export const bnLeading = 'max-lg:[&:lang(bn)]:leading-[1.6]';

export function Shell<K extends string>({
  data: { locale, t, header, rail },
  name,
  nav,
  links = [],
  active,
  select,
  action,
  children,
  memory = false,
  title,
  lede,
}: {
  data: WorkspaceProps;
  /** What this workspace is called, over its sections. */
  name: string;
  nav: { id: K; icon: LucideIcon; label: string; count?: number }[];
  /** Pages of their own that belong with these sections, after them. */
  links?: { href: string; icon: LucideIcon; label: string; count?: number }[];
  active: K;
  select: (tab: K) => void;
  action?: ReactNode;
  children: ReactNode;
  /** The browser refused to store a choice, so it lasts only until the page closes. */
  memory?: boolean;
  /** What matters now, as a sentence. The section's name when left out. */
  title?: string | undefined;
  /** One line under the title: what happens next. */
  lede?: string | undefined;
}) {
  const [folded, setFolded] = useState(rail === 'closed' ? true : rail === 'open' ? false : null);
  const fold = () => {
    // Not chosen yet: narrow screens start folded, wide ones open.
    const next = !(folded ?? !matchMedia('(min-width: 80rem)').matches);
    smoothly(() => setFolded(next));
    rememberPanel('rail', next ? 'closed' : 'open');
  };
  return (
    <div className="min-h-dvh">
      <a
        className="sr-only focus:not-sr-only focus:fixed focus:top-1 focus:z-50 focus:bg-surface focus:p-4"
        href="#main"
      >
        {t.skip}
      </a>
      {header}
      <div
        className={cn(
          'lg:grid',
          folded === true && 'lg:grid-cols-[5.5rem_minmax(0,1fr)]',
          folded === false &&
            'lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[16rem_minmax(0,1fr)]',
          folded === null &&
            'lg:grid-cols-[5.5rem_minmax(0,1fr)] xl:grid-cols-[16rem_minmax(0,1fr)]',
        )}
      >
        {/* The labels follow the rail's own width: beside the icon when open, under it when folded.
            Phones get the same sections as a bottom bar. */}
        <aside className="@container/rail lg:sticky lg:top-16 lg:flex lg:h-[calc(100dvh-4rem)] lg:flex-col lg:overflow-y-auto lg:border-r lg:border-line lg:bg-surface">
          <p className="mx-6 mt-8 mb-3 hidden text-sm text-muted @min-[12rem]/rail:lg:block">
            {name}
          </p>
          <nav
            aria-label={name}
            style={{ '--sections': nav.length + links.length } as React.CSSProperties}
            className="grid grid-cols-[repeat(var(--sections),minmax(0,1fr))] gap-1 px-2 pb-3 max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-20 max-md:border-t max-md:border-line max-md:bg-surface max-md:pt-2 max-md:pb-[max(0.5rem,env(safe-area-inset-bottom))] max-md:shadow-float md:max-lg:px-8 md:max-lg:pt-3 lg:grid-cols-1 lg:gap-1.5 lg:px-2 lg:pt-4 @min-[12rem]/rail:lg:px-4 @min-[12rem]/rail:lg:pt-0"
          >
            {nav.map(({ id, icon: Icon, label, count }) => (
              <button
                type="button"
                key={id}
                aria-current={id === active ? 'page' : undefined}
                className={cn(
                  railItem,
                  'aria-[current=page]:bg-navy aria-[current=page]:text-canvas',
                )}
                onClick={() => select(id)}
              >
                <RailIcon icon={Icon} count={count} locale={locale} />
                {label}
              </button>
            ))}
            {links.map(({ href, icon, label, count }) => (
              <Link key={href} href={href} className={railItem}>
                <RailIcon icon={icon} count={count} locale={locale} />
                {label}
              </Link>
            ))}
          </nav>
          <button
            type="button"
            onClick={fold}
            className={cn(
              railItem,
              'mx-2 mt-auto mb-4 text-muted max-lg:hidden @min-[12rem]/rail:mx-4',
            )}
          >
            <PanelLeftClose
              aria-hidden="true"
              className="hidden size-5 @min-[12rem]/rail:block"
              strokeWidth={1.6}
            />
            <PanelLeftOpen
              aria-hidden="true"
              className="size-5 @min-[12rem]/rail:hidden"
              strokeWidth={1.6}
            />
            <span className="hidden @min-[12rem]/rail:inline">{t.fold}</span>
            <span className="@min-[12rem]/rail:hidden">{t.unfold}</span>
          </button>
        </aside>
        <main
          id="main"
          className="mx-auto w-full min-w-0 max-w-[1330px] px-4 pt-6 pb-28 sm:px-8 md:pb-16 lg:pt-10 xl:px-12"
        >
          <header className="mb-8 motion-safe:animate-rise-in md:mb-10">
            <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
              <div className="min-w-0">
                <h1 className="max-w-[18ch] text-[2rem] leading-[1.08] tracking-[-0.035em] text-balance text-ink sm:text-[2.75rem] lg:text-[3.25rem] [&:lang(bn)]:leading-[1.3]">
                  {title ?? nav.find((n) => n.id === active)?.label}
                </h1>
                {lede && (
                  <p className="mt-3 max-w-[62ch] text-[0.9375rem] text-pretty text-muted sm:text-lg">
                    {lede}
                  </p>
                )}
              </div>
              {action && <div className="max-sm:w-full max-sm:[&>*]:w-full">{action}</div>}
            </div>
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

/** A section's icon with how many things in it wait for the person. */
function RailIcon({
  icon: Icon,
  count,
  locale,
}: {
  icon: LucideIcon;
  count: number | undefined;
  locale: Locale;
}) {
  return (
    <span className="relative">
      <Icon aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.6} />
      {!!count && (
        <span className="absolute -top-2 left-3 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-accent px-1 text-[0.6875rem] leading-none font-medium text-canvas tabular-nums">
          {formatNumber(count, locale)}
        </span>
      )}
    </span>
  );
}

/** One section in the rail, and the button that folds it. */
const railItem =
  'flex min-h-12 items-center justify-center gap-x-2 rounded-sm px-1 py-2 text-sm hover:bg-subtle max-md:flex-col max-md:gap-y-0.5 max-md:py-1.5 max-md:text-[0.8125rem] lg:flex-col lg:gap-y-1 lg:text-center lg:text-xs lg:leading-tight @min-[12rem]/rail:lg:flex-row @min-[12rem]/rail:lg:justify-start @min-[12rem]/rail:lg:gap-3 @min-[12rem]/rail:lg:px-3 @min-[12rem]/rail:lg:text-left @min-[12rem]/rail:lg:text-base';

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
      className={`relative block shrink-0 overflow-hidden rounded-sm bg-tint-mist ${className}`}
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
          <dd className={c.date ? 'text-navy' : 'text-muted'}>{c.date ?? pending}</dd>
        </div>
      ))}
    </dl>
  );
}
