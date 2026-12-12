import Link from 'next/link';
import { Check, Minus, type LucideIcon } from 'lucide-react';
import { formatNumber } from '@renthome/i18n/format';
import type { ReactNode } from 'react';
import { ListingPhoto } from '@/features/listing/listing-photo';
import type { WorkspaceProps } from './workspace-page';

export type Unit = WorkspaceProps['rows'][number];
export const primary =
  'inline-flex min-h-11 items-center justify-center rounded-sm bg-navy px-4 text-sm font-medium text-canvas hover:bg-ink disabled:opacity-50';
export const secondary =
  'inline-flex min-h-11 items-center justify-center rounded-sm border border-line-strong bg-surface px-4 text-sm font-medium text-navy hover:border-navy';
export function Shell<K extends string>({
  data: { locale, t, skyline },
  role,
  nav,
  active,
  select,
  action,
  children,
  memory,
}: {
  data: WorkspaceProps;
  role: 'host' | 'admin';
  nav: { id: K; icon: LucideIcon; label: string; count?: number }[];
  active: K;
  select: (tab: K) => void;
  action?: ReactNode;
  children: ReactNode;
  memory: boolean;
}) {
  const title = role === 'host' ? t.owner : t.admin;
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] xl:grid-cols-[16rem_minmax(0,1fr)]">
      <a
        className="sr-only focus:not-sr-only focus:fixed focus:top-1 focus:z-50 focus:bg-surface focus:p-4"
        href="#main"
      >
        {t.skip}
      </a>
      <aside className="bg-midnight text-on-midnight lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:overflow-y-auto">
        <div className="flex items-center justify-between px-4 py-2 lg:px-6 lg:py-6">
          <Link
            href={`/${locale}`}
            aria-label={t.home}
            className="inline-flex min-h-11 items-center text-xl font-semibold tracking-tight"
          >
            bhara<i className="font-serif text-2xl font-normal">ghor</i>
          </Link>
          <Link
            href={`/${locale === 'bn' ? 'en' : 'bn'}/${role}`}
            title={t.switchLanguageLabel}
            lang={locale === 'bn' ? 'en' : 'bn'}
            hrefLang={locale === 'bn' ? 'en' : 'bn'}
            className="grid min-h-11 place-items-center px-2 text-sm underline underline-offset-4"
          >
            {t.switchLanguage}
          </Link>
        </div>
        <p className="mx-6 mt-6 mb-4 hidden border-t border-on-midnight-muted/25 pt-6 text-sm text-on-midnight-muted lg:block">
          {title}
        </p>
        <nav
          aria-label={title}
          className="grid grid-cols-3 gap-1 px-2 pb-3 lg:grid-cols-1 lg:gap-2 lg:px-4"
        >
          {nav.map(({ id, icon: Icon, label, count }) => (
            <button
              type="button"
              key={id}
              aria-current={id === active ? 'page' : undefined}
              className="flex min-h-12 flex-wrap items-center justify-center gap-x-2 rounded-sm px-1 py-2 text-sm hover:bg-midnight-2 aria-[current=page]:bg-canvas aria-[current=page]:text-ink lg:justify-start lg:gap-3 lg:px-3 lg:text-base"
              onClick={() => select(id)}
            >
              <Icon aria-hidden="true" className="hidden size-5 sm:block" strokeWidth={1.6} />
              {label}
              {!!count && (
                <span className="text-sm tabular-nums lg:ml-auto">
                  {formatNumber(count, locale)}
                </span>
              )}
            </button>
          ))}
        </nav>
        <div className="mt-auto hidden overflow-hidden pt-10 lg:block">
          <div className="-ml-10 w-[185%]">{skyline}</div>
        </div>
      </aside>
      <main
        id="main"
        className="mx-auto w-full min-w-0 max-w-[1330px] px-4 pt-6 pb-16 sm:px-8 lg:pt-10 xl:px-14"
      >
        <div className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
          <span className="rounded-xs bg-tint-plaster px-2 py-1 font-medium text-navy">
            {t.demo}
          </span>
          <span className="lg:hidden">{title}</span>
          <span>{t.notice}</span>
        </div>
        {memory && (
          <p role="alert" className="mb-4 text-warn-ink">
            {t.memory}
          </p>
        )}
        <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl tracking-tight sm:text-4xl lg:text-5xl">
            {nav.find((n) => n.id === active)?.label}
          </h1>
          {action}
        </header>
        <div key={active} className="motion-safe:animate-fade-in">
          {children}
        </div>
      </main>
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
