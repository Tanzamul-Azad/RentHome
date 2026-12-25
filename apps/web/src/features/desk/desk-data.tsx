'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button, buttonStyles } from '@renthome/ui/button';
import { useSession } from '@/features/auth/session';
import { useUserResource } from '@/features/saved/user-resource';
import { Gate } from '@/features/workspace/gate';
import { Desk } from './desk';
import { desk } from './desk-api';
import type { DeskProps } from './desk-props';

/** Opens the review desk to our reviewers; the API refuses everyone else as well. */
export function DeskData(props: DeskProps) {
  const user = useSession();
  const reviewer = user?.reviewer ? user.id : null;
  const resource = useUserResource(desk, user === undefined ? undefined : reviewer);
  const here = usePathname();
  const { t, d, locale } = props;

  if (reviewer && resource.status === 'ready') return <Desk {...props} desk={resource.data} />;
  if (reviewer && resource.status === 'failed')
    return (
      <Gate
        header={props.header}
        loading={null}
        title={d.loadFailed}
        action={<Button onClick={() => desk.follow(reviewer)}>{t.retry}</Button>}
      />
    );
  return (
    <Gate
      header={props.header}
      loading={user === undefined || reviewer ? d.loading : null}
      title={user ? d.refusedTitle : d.signInTitle}
      lede={user ? d.refusedLede : d.signInLede}
      action={
        <Link
          className={buttonStyles()}
          href={user ? `/${locale}/host` : `/${locale}/signin?next=${encodeURIComponent(here)}`}
        >
          {user ? d.myPlaces : t.signIn}
        </Link>
      }
    />
  );
}
