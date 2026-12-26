'use client';

import Link from 'next/link';
import { useParams, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { Button, buttonStyles } from '@findspace/ui/button';
import { cn } from '@findspace/ui/cn';
import { Skeleton } from '@findspace/ui/skeleton';
import { PersonHero } from '@/components/person-hero';
import { useSession } from '@/features/auth/session';
import { useUserResource } from '@/features/saved/user-resource';
import student from '@/images/scenes/student.webp';
import { rememberPanel } from '@/lib/panels';
import { smoothly } from '@/lib/smoothly';
import { InboxList } from './inbox-list';
import { fetchInbox, inbox } from './messages-api';
import type { MessagesProps } from './messages-page';
import { Thread } from './thread';

const LOOK_EVERY = 30_000;

/** Both sides of every conversation: the list and the open one on a computer, one at a time on a phone. */
export function Messages(data: MessagesProps) {
  const { t, locale } = data;
  const params = useParams<{ id?: string }>();
  const here = usePathname();
  const user = useSession();
  const { status, data: rows } = useUserResource(
    inbox,
    user === undefined ? undefined : (user?.id ?? null),
  );
  const [folded, setFolded] = useState(data.remembered === 'closed');
  const ready = status === 'ready';

  useEffect(() => {
    if (!ready) return;
    const look = () =>
      document.visibilityState === 'visible' &&
      void fetchInbox().then(
        (next) => inbox.update(() => next),
        () => undefined,
      );
    const timer = setInterval(look, LOOK_EVERY);
    return () => clearInterval(timer);
  }, [ready]);

  if (user === undefined || (user && !ready && status !== 'failed'))
    return (
      <div role="status" className="grid gap-4 py-8 lg:grid-cols-[22rem_1fr]">
        <span className="sr-only">{t.loading}</span>
        <Skeleton className="h-[60dvh] rounded-lg" />
        <Skeleton className="h-[60dvh] rounded-lg max-lg:hidden" />
      </div>
    );

  if (!user || status === 'failed' || rows.length === 0) {
    const [title, lede, action] = !user
      ? [
          t.signInTitle,
          t.signInLede,
          <Link
            key="in"
            className={buttonStyles({ variant: 'on-dark' })}
            href={`/${locale}/signin?next=${encodeURIComponent(here)}`}
          >
            {t.signIn}
          </Link>,
        ]
      : status === 'failed'
        ? [
            t.loadFailed,
            '',
            <Button key="again" variant="on-dark" onClick={() => inbox.follow(user.id)}>
              {t.retry}
            </Button>,
          ]
        : [
            t.none,
            t.noneBody,
            <Link
              key="find"
              className={buttonStyles({ variant: 'on-dark' })}
              href={`/${locale}/search`}
            >
              {t.find}
            </Link>,
          ];
    return (
      <PersonHero title={title} lead={lede} scene={student}>
        {action}
      </PersonHero>
    );
  }

  const open = params.id;
  return (
    <div
      // An open conversation needs the bottom of a phone for the writing line.
      data-bottom-bar={open ? 'none' : undefined}
      className={cn(
        'my-4 grid overflow-hidden rounded-lg border border-line-strong bg-surface md:my-6',
        'lg:h-[calc(100dvh-7.5rem)] lg:min-h-[32rem]',
        folded ? 'lg:grid-cols-[5.5rem_minmax(0,1fr)]' : 'lg:grid-cols-[23rem_minmax(0,1fr)]',
        // On a phone the conversation is the screen: edge to edge, right under the header.
        open &&
          'max-md:mx-[calc(50%-50vw)] max-md:my-0 max-md:h-[calc(100dvh-3.5rem)] max-md:rounded-none max-md:border-0 md:max-lg:h-[calc(100dvh-7.5rem)]',
      )}
    >
      <div className={cn('min-h-0 min-w-0 border-line lg:border-r', open && 'max-lg:hidden')}>
        <InboxList
          rows={rows}
          current={open}
          folded={folded}
          onFold={() => {
            smoothly(() => setFolded(!folded));
            rememberPanel('inbox', folded ? 'open' : 'closed');
          }}
          data={data}
        />
      </div>
      <div className={cn('min-h-0 min-w-0', !open && 'max-lg:hidden')}>
        {open ? (
          <Thread key={open} id={open} data={data} />
        ) : (
          <div className="flex h-full flex-col justify-end bg-navy p-10 text-on-midnight xl:p-14">
            <ShieldCheck aria-hidden="true" className="size-12 text-sun" strokeWidth={1.2} />
            <h1 className="mt-5 max-w-[16ch] text-[2.75rem] leading-[1.08] tracking-[-0.035em] text-balance xl:text-[4rem] [&:lang(bn)]:leading-[1.3]">
              {t.pick}
            </h1>
            <p className="mt-4 max-w-[44ch] text-lg text-on-midnight-muted">{t.rule}</p>
          </div>
        )}
      </div>
    </div>
  );
}
