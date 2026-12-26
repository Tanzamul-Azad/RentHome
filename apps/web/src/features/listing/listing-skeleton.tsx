import { Skeleton } from '@findspace/ui/skeleton';

/** Same grid as the listing page, so the page does not jump when it arrives. */
export function ListingSkeleton() {
  return (
    <div aria-busy="true" className="pt-2">
      <Skeleton className="h-11 w-36" />
      <div className="mt-2 grid gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-x-12 lg:gap-y-6 xl:grid-cols-[minmax(0,1fr)_26rem]">
        <div className="lg:col-start-1 lg:row-start-1">
          <Skeleton className="aspect-[4/3] w-full rounded-lg md:aspect-[2/1]" />
        </div>
        <div className="lg:col-start-1 lg:row-start-2">
          <Skeleton className="mt-3 h-7 w-72 max-w-full rounded-full" />
          <Skeleton className="mt-4 h-7 w-80 max-w-full rounded-full" />
          <Skeleton className="mt-4 h-11 w-64 max-w-full rounded-sm" />
        </div>
        <Skeleton className="h-[28rem] w-full rounded-lg lg:col-start-2 lg:row-span-2 lg:row-start-1" />
      </div>
    </div>
  );
}
