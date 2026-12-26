import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@findspace/ui/cn';
import { Skeleton } from '@findspace/ui/skeleton';
import { secondary } from '@/features/workspace/shared';
import type { DeskProps } from './desk-props';
import type { Fetched } from './use-fetched';

/** A section's data once it is here; a skeleton before that, and a way on when it fails. */
export function Loaded<T>({
  from: { data, failed, reload },
  d,
  className = 'h-72',
  children,
}: {
  from: Pick<Fetched<T>, 'data' | 'failed' | 'reload'>;
  d: DeskProps['d'];
  /** How tall the skeleton is. */
  className?: string;
  children: (data: T) => ReactNode;
}) {
  if (failed)
    return (
      <div role="alert" className="flex flex-wrap items-center gap-4 py-4">
        <p className="text-lg text-accent">{d.loadFailed}</p>
        <button type="button" className={secondary} onClick={reload}>
          {d.retry}
        </button>
      </div>
    );
  if (data === undefined)
    return (
      <div role="status">
        <span className="sr-only">{d.loading}</span>
        <Skeleton className={cn('w-full rounded-lg', className)} />
      </div>
    );
  return children(data);
}

/** A list with nothing in it: what that means, on a ground of its own. */
export function Nothing({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <div
      role="status"
      className="flex flex-col justify-between gap-8 rounded-lg bg-tint-sky p-5 md:gap-10 md:p-10 lg:min-h-80"
    >
      <Icon
        aria-hidden="true"
        className="size-11 text-navy md:size-16 lg:size-20"
        strokeWidth={0.9}
      />
      <p className="max-w-[24ch] text-2xl font-medium tracking-[-0.03em] text-balance text-ink md:text-[2.25rem] md:leading-[1.12] [&:lang(bn)]:leading-[1.4]">
        {children}
      </p>
    </div>
  );
}

/** The end of a long list: how much of it shows, and the next page. */
export function More({
  d,
  showing,
  next,
  busy,
  onMore,
  label = d.common.showMore,
}: {
  d: DeskProps['d'];
  showing?: string;
  next: number | null;
  busy: boolean;
  onMore: () => void;
  label?: string;
}) {
  if (!showing && !next) return null;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-4">
      {next !== null && (
        <button type="button" className={secondary} disabled={busy} onClick={onMore}>
          {label}
        </button>
      )}
      {showing && <p className="text-sm text-muted tabular-nums">{showing}</p>}
    </div>
  );
}
