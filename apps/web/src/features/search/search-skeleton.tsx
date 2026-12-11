import { Skeleton } from '@renthome/ui/skeleton';
import type { Dictionary } from '@/i18n/dictionary';
import { SearchLayout } from './search-layout';

/** Same geometry as the loaded page, so nothing shifts when results arrive. */
export function SearchSkeleton({ t }: { t: Dictionary }) {
  return (
    <SearchLayout
      filters={
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-11 w-full rounded-full md:max-w-3xl" />
          <Skeleton className="h-11 w-32 rounded-full md:hidden" />
          <Skeleton className="ml-auto h-11 w-44 rounded-full md:hidden" />
        </div>
      }
      map={<div className="hidden h-full rounded-lg border border-line bg-tint-sky lg:block" />}
    >
      <div className="mb-6" aria-busy="true">
        <h1 id="results-heading" className="sr-only">
          {t.search.resultsLabel}
        </h1>
        <Skeleton className="h-12 w-80" />
        <Skeleton className="mt-3 h-5 w-[28rem] max-w-full" />
      </div>
      <div className="flex flex-col gap-4">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="grid grid-cols-1 gap-3 rounded-lg border border-line p-2 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:gap-5 xl:grid-cols-[minmax(0,17.5rem)_minmax(0,1fr)]"
          >
            <Skeleton className="aspect-[4/3] w-full rounded-md" />
            <div className="flex flex-col gap-3 px-2 pb-2 md:px-0 md:py-1.5">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-9 w-40" />
              <Skeleton className="h-4 w-64" />
              <Skeleton className="mt-auto h-6 w-72" />
            </div>
          </div>
        ))}
      </div>
    </SearchLayout>
  );
}
