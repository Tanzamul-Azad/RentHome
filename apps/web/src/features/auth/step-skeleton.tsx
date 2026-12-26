import { Skeleton } from '@findspace/ui/skeleton';

/** Stands in for a step's form while its code loads (normally already fetched in the background). */
export function StepSkeleton() {
  return (
    <div className="mt-8 grid gap-3" aria-hidden="true">
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="mt-3 h-12 w-full rounded-sm" />
    </div>
  );
}
