'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { StaffSection } from '@findspace/contracts';
import { buttonStyles } from '@findspace/ui/button';
import { useSession } from '@/features/auth/session';
import { Gate } from '@/features/workspace/gate';
import { Console } from './console';
import { SecondStepGate } from './second-step';
import type { DeskProps } from './desk-props';

const noSections: StaffSection[] = [];

/** Opens the console to our staff; the API refuses everyone else as well. */
export function DeskData(props: DeskProps) {
  const user = useSession();
  const here = usePathname();
  const { t, d, locale } = props;
  const sections = user?.staff ?? noSections;

  if (sections.length > 0) {
    return (
      <SecondStepGate
        t={d.secondStep}
        retry={d.retry}
        errorPrefix={props.errorPrefix}
        locale={locale}
        header={props.header}
      >
        <Console {...props} sections={sections} />
      </SecondStepGate>
    );
  }
  return (
    <Gate
      header={props.header}
      loading={user === undefined ? d.loading : null}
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
