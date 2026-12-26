import type { ReactNode } from 'react';
import { Skeleton } from '@findspace/ui/skeleton';

/** What a workspace shows before it can open: a skeleton, or why not and the one thing to do. */
export function Gate({
  header,
  loading,
  title,
  lede,
  action,
}: {
  header: ReactNode;
  /** What screen readers hear while it loads; the message shows once this is null. */
  loading: string | null;
  title: string;
  lede?: string | undefined;
  action: ReactNode;
}) {
  return (
    <div className="min-h-dvh">
      {header}
      <main id="main" className="mx-auto w-full max-w-[1330px] px-4 py-10 sm:px-8 xl:px-14">
        {loading ? (
          <div role="status" className="grid gap-4">
            <span className="sr-only">{loading}</span>
            <Skeleton className="h-12 w-72 rounded-sm" />
            <Skeleton className="h-28 w-full rounded-lg" />
            <Skeleton className="h-40 w-full rounded-lg" />
          </div>
        ) : (
          <section className="max-w-2xl py-6 md:py-14">
            <h1 className="text-[2rem] leading-[1.08] tracking-[-0.035em] text-balance text-ink sm:text-[2.75rem] lg:text-[3.25rem] [&:lang(bn)]:leading-[1.3]">
              {title}
            </h1>
            {lede && <p className="mt-4 text-lg text-muted">{lede}</p>}
            {/* Phones: the one action spans the page, in reach of the thumb. */}
            <div className="mt-7 flex flex-wrap gap-3 max-sm:*:w-full">{action}</div>
          </section>
        )}
      </main>
    </div>
  );
}
