'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { lazy, Suspense } from 'react';
import type { Locale } from '@renthome/i18n/locales';
import { Button, buttonStyles } from '@renthome/ui/button';
import { Skeleton } from '@renthome/ui/skeleton';
import { PersonHero } from '@/components/person-hero';
import { useSession } from '@/features/auth/session';
import type { Dictionary } from '@/i18n/dictionary';
import room from '@/images/scenes/room.webp';
import { savedPlaces } from './saved-store';
import { useUserResource } from './user-resource';

const SavedContent = lazy(() => import('./saved-content'));

export type SavedText = Pick<Dictionary, 'saved' | 'listing'> &
  Pick<Dictionary['search'], 'save' | 'why' | 'sort' | 'more' | 'sample'> &
  Pick<Dictionary['detail'], 'cost' | 'commute' | 'availability' | 'included' | 'facts'> & {
    advance: string;
    audience: string;
    any: string;
    checks: string;
    signIn: string;
    find: string;
    /** Says that the person in the picture is made with AI. */
    person: string;
  };

export interface SavedProps {
  locale: Locale;
  compare: boolean;
  text: SavedText;
}

export function SavedSkeleton({ label }: { label: string }) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <Skeleton className="h-32 w-full rounded-lg" />
      <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <Skeleton key={index} className="h-80 rounded-lg" />
        ))}
      </div>
    </div>
  );
}

export function SavedWorkspace(props: SavedProps) {
  const { text, locale, compare } = props;
  const s = text.saved;
  const user = useSession();
  const resource = useUserResource(
    savedPlaces,
    user === undefined ? undefined : (user?.id ?? null),
  );
  const query = useSearchParams().toString();
  const base = `/${locale}/me/saved`;
  const here = base + (compare ? '/compare' : '') + (query ? `?${query}` : '');
  const loading = <SavedSkeleton label={s.loading} />;
  if (user === undefined || (user && ['idle', 'loading'].includes(resource.status))) return loading;
  if (user && resource.status === 'ready' && resource.data.size) {
    return (
      <Suspense fallback={loading}>
        <SavedContent key={user.id} {...props} ids={resource.data} />
      </Suspense>
    );
  }
  const failed = user && resource.status === 'failed';
  return (
    <PersonHero
      title={s.title}
      lead={failed ? s.error : user ? s.empty : s.signIn}
      alert={!!failed}
      scene={room}
      note={text.person}
    >
      <div className="flex flex-wrap gap-3">
        {failed && (
          <Button variant="on-dark" onClick={() => savedPlaces.follow(user.id)}>
            {s.retry}
          </Button>
        )}
        {!user && (
          <Link
            className={buttonStyles({ variant: 'on-dark' })}
            href={`/${locale}/signin?next=${encodeURIComponent(here)}`}
          >
            {text.signIn}
          </Link>
        )}
        <Link
          className={buttonStyles({ variant: user && !failed ? 'on-dark' : 'on-photo' })}
          href={`/${locale}/search`}
        >
          {text.find}
        </Link>
      </div>
    </PersonHero>
  );
}
