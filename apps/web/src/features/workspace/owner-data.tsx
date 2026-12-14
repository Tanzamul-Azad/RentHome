'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { AvailabilityAction, ListerPlace } from '@renthome/contracts';
import { Button, buttonStyles } from '@renthome/ui/button';
import { Skeleton } from '@renthome/ui/skeleton';
import { useSession } from '@/features/auth/session';
import { userResource, useUserResource } from '@/features/saved/user-resource';
import { ApiError, newIdempotencyKey } from '@/lib/api';
import { Owner, type ChangeResult } from './owner';
import { changeAvailability, fetchPlaces } from './places-api';
import type { WorkspaceProps } from './workspace-page';

const places = userResource<ListerPlace[]>(fetchPlaces, []);

/** The owner workspace for the signed-in lister, over their own places from the API. */
export function OwnerData(props: WorkspaceProps & { resume: string }) {
  const user = useSession();
  const resource = useUserResource(places, user === undefined ? undefined : (user?.id ?? null));
  const here = usePathname();
  const { t, locale } = props;

  async function onChange(place: ListerPlace, action: AvailabilityAction): Promise<ChangeResult> {
    try {
      const next = await changeAvailability(place, action, newIdempotencyKey());
      places.update((list) => list.map((item) => (item.id === next.id ? next : item)));
      return 'saved';
    } catch (error) {
      if (error instanceof ApiError && error.code === 'VERSION_CONFLICT' && user) {
        // Someone changed it elsewhere: show the latest before they try again. The list is swapped
        // in place, so the workspace (and its conflict notice) stays on screen; if this read fails
        // too, the notice still says to try again and the next change reads afresh.
        void fetchPlaces().then(
          (latest) => places.update(() => latest),
          () => undefined,
        );
        return 'conflict';
      }
      return 'failed';
    }
  }

  if (user && resource.status === 'ready') {
    return <Owner {...props} places={resource.data} onChange={onChange} />;
  }
  const failed = user && resource.status === 'failed';
  return (
    <div className="min-h-dvh">
      {props.header}
      <main id="main" className="mx-auto w-full max-w-[1330px] px-4 py-10 sm:px-8 xl:px-14">
        {user === undefined || (user && !failed) ? (
          <div role="status" className="grid gap-4">
            <span className="sr-only">{t.loading}</span>
            <Skeleton className="h-12 w-72 rounded-sm" />
            <Skeleton className="h-28 w-full rounded-lg" />
            <Skeleton className="h-40 w-full rounded-lg" />
          </div>
        ) : (
          <section className="grid items-end gap-6 overflow-hidden rounded-xl bg-linear-135 from-tint-sky to-tint-mint pt-10 md:grid-cols-2 md:pt-16">
            <div className="px-6 pb-10 md:pb-16 md:pl-12">
              <h1 className="text-4xl tracking-tight max-sm:text-[2rem] max-sm:[&:lang(bn)]:leading-[1.3] md:text-5xl">
                {failed ? t.loadFailed : t.signInTitle}
              </h1>
              {!failed && <p className="mt-4 max-w-md text-lg text-navy">{t.signInLede}</p>}
              {/* Phones: the one action spans the panel, in reach of the thumb. */}
              <div className="mt-7 flex flex-wrap gap-3 max-sm:*:w-full">
                {failed ? (
                  <Button onClick={() => places.follow(user.id)}>{t.retry}</Button>
                ) : (
                  <Link
                    className={buttonStyles()}
                    href={`/${locale}/signin?next=${encodeURIComponent(here)}`}
                  >
                    {t.signIn}
                  </Link>
                )}
              </div>
            </div>
            {props.skyline}
          </section>
        )}
      </main>
    </div>
  );
}
