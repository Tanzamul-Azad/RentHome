import type { ReactNode } from 'react';
import { cn } from '@renthome/ui/cn';
import { Skeleton } from '@renthome/ui/skeleton';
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
