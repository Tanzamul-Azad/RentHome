'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { lazy, Suspense, type ReactNode } from 'react';
import type { Locale } from '@renthome/i18n/locales';
import { Button, buttonStyles } from '@renthome/ui/button';
import { Skeleton } from '@renthome/ui/skeleton';
import { useSession } from '@/features/auth/session';
import type { Dictionary } from '@/i18n/dictionary';
import { savedPlaces } from './saved-store';
import { useUserResource } from './user-resource';

const SavedContent = lazy(() => import('./saved-content'));

export type SavedText = Pick<Dictionary, 'saved' | 'listing'> &
  Pick<Dictionary['search'], 'save' | 'sort' | 'more' | 'sample'> &
  Pick<Dictionary['detail'], 'cost' | 'commute' | 'availability' | 'included' | 'facts'> & {
    advance: string;
    audience: string;
    any: string;
    checks: string;
    signIn: string;
    find: string;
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

export function SavedWorkspace({ children, ...props }: SavedProps & { children: ReactNode }) {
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
    <section className="grid items-end gap-6 overflow-hidden rounded-xl bg-tint-sky pt-10 md:grid-cols-2 md:pt-16">
      <div className="px-6 md:pb-16 md:pl-12">
        <h1 className="text-4xl tracking-tight md:text-5xl">{s.title}</h1>
        <p className="mt-4 max-w-md text-lg text-navy" role={failed ? 'alert' : undefined}>
          {failed ? s.error : user ? s.empty : s.signIn}
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          {failed && <Button onClick={() => savedPlaces.follow(user.id)}>{s.retry}</Button>}
          {!user && (
            <Link
              className={buttonStyles()}
              href={`/${locale}/signin?next=${encodeURIComponent(here)}`}
            >
              {text.signIn}
            </Link>
          )}
          <Link
            className={buttonStyles({ variant: user && !failed ? 'primary' : 'secondary' })}
            href={`/${locale}/search`}
          >
            {text.find}
          </Link>
        </div>
      </div>
      {children}
    </section>
  );
}
