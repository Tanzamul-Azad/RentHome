import { cn } from '@renthome/ui/cn';
import { Skeleton } from '@renthome/ui/skeleton';
import type { Dictionary } from '@/i18n/dictionary';
import { SearchLayout } from './search-layout';

/** Same geometry as the loaded page, so nothing shifts when results arrive. */
export function SearchSkeleton({ t }: { t: Dictionary }) {
  return (
    <SearchLayout
      sentence={t.panels.openFilters}
      split={undefined}
      t={t.panels}
      filters={
        <div className="flex flex-wrap gap-2">
          <Skeleton className="mb-1 h-14 w-full rounded-full lg:hidden" />
          <Skeleton className="h-11 w-full rounded-full md:max-w-3xl" />
          <Skeleton className="h-11 w-32 rounded-full md:hidden" />
          <Skeleton className="ml-auto h-11 w-44 rounded-full md:hidden" />
        </div>
      }
      map={<div className="hidden h-full rounded-lg border border-line bg-tint-sky lg:block" />}
    >
      <div className="mb-4 lg:mb-6" aria-busy="true">
        <h1 id="results-heading" className="sr-only">
          {t.search.resultsLabel}
        </h1>
        <Skeleton className="h-11 w-52 md:h-12 md:w-80" />
        <Skeleton className="mt-1 h-5 w-[28rem] lg:mt-3 max-w-full" />
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        {[true, false, false].map((wide, i) => (
          <div
            key={i}
            className={cn(
              'overflow-hidden rounded-lg border border-line-strong bg-surface',
              wide && 'md:col-span-2',
            )}
          >
            <Skeleton
              className={cn(
                'rounded-none',
                wide ? 'aspect-[4/5] sm:aspect-[16/10] lg:aspect-[16/9]' : 'aspect-[4/3]',
              )}
            />
            <div className="flex flex-col gap-3 p-4 md:px-5">
              <Skeleton className="h-4 w-64 max-w-full" />
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-4 w-56 max-w-full" />
            </div>
          </div>
        ))}
      </div>
    </SearchLayout>
  );
}
