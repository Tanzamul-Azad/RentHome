'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { AvailabilityAction, ListerPlace } from '@findspace/contracts';
import { Button, buttonStyles } from '@findspace/ui/button';
import { useSession } from '@/features/auth/session';
import { userResource, useUserResource } from '@/features/saved/user-resource';
import { inbox } from '@/features/messages/messages-api';
import { ApiError, newIdempotencyKey } from '@/lib/api';
import { Gate } from './gate';
import { Owner, type ChangeResult } from './owner';
import { changeAvailability, fetchPlaces } from './places-api';
import type { WorkspaceProps } from './workspace-page';

const places = userResource<ListerPlace[]>(fetchPlaces, []);

/** The owner workspace for the signed-in lister, over their own places from the API. */
export function OwnerData(props: WorkspaceProps & { resume: string }) {
  const user = useSession();
  const owner = user === undefined ? undefined : (user?.id ?? null);
  const resource = useUserResource(places, owner);
  const { data: conversations } = useUserResource(inbox, owner);
  const here = usePathname();
  const { t, locale } = props;

  async function onChange(place: ListerPlace, action: AvailabilityAction): Promise<ChangeResult> {
    try {
      const next = await changeAvailability(place, action, newIdempotencyKey());
      places.update((list) =>
        list.map((item) => (item.id === next.id ? { ...next, fee: item.fee } : item)),
      );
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
    return (
      <Owner {...props} places={resource.data} conversations={conversations} onChange={onChange} />
    );
  }
  const failed = user && resource.status === 'failed';
  return (
    <Gate
      header={props.header}
      loading={user === undefined || (user && !failed) ? t.loading : null}
      title={failed ? t.loadFailed : t.signInTitle}
      lede={failed ? undefined : t.signInLede}
      action={
        failed ? (
          <Button onClick={() => places.follow(user.id)}>{t.retry}</Button>
        ) : (
          <Link
            className={buttonStyles()}
            href={`/${locale}/signin?next=${encodeURIComponent(here)}`}
          >
            {t.signIn}
          </Link>
        )
      }
    />
  );
}
