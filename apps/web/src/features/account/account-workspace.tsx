'use client';

import Link from 'next/link';
import { lazy, Suspense } from 'react';
import type { Locale } from '@renthome/i18n/locales';
import { buttonStyles } from '@renthome/ui/button';
import { Skeleton } from '@renthome/ui/skeleton';
import { PersonHero } from '@/components/person-hero';
import { useSession } from '@/features/auth/session';
import type { SentenceText } from '@/features/search/search-sentence';
import type { Dictionary } from '@/i18n/dictionary';
import student from '@/images/scenes/student.webp';

const AccountContent = lazy(() => import('./account-content'));

export interface AccountText extends Pick<Dictionary, 'account'> {
  about: Dictionary['auth']['about'];
  looking: Dictionary['auth']['looking'];
  common: Dictionary['auth']['common'];
  types: Dictionary['search']['type'];
  sentence: SentenceText;
  links: Record<
    'saved' | 'messages' | 'host' | 'finish' | 'signOut' | 'signedOut' | 'signIn' | 'privacy',
    string
  >;
  /** Says that the person in the picture is made with AI. */
  person: string;
}

export interface AccountProps {
  locale: Locale;
  text: AccountText;
}

export function AccountSkeleton({ label }: { label: string }) {
  return (
    <div
      role="status"
      className="mt-6 grid gap-5 md:mt-10 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-8"
    >
      <span className="sr-only">{label}</span>
      <Skeleton className="h-72 rounded-lg" />
      <div className="grid gap-5">
        <Skeleton className="h-72 rounded-lg" />
        <Skeleton className="h-44 rounded-lg" />
      </div>
    </div>
  );
}

/** The account page: what the person told us, or the way to sign in. */
export function AccountWorkspace({ locale, text }: AccountProps) {
  const user = useSession();
  const loading = <AccountSkeleton label={text.account.loading} />;
  if (user === undefined) return loading;
  if (user)
    return (
      <Suspense fallback={loading}>
        <AccountContent key={user.id} user={user} locale={locale} text={text} />
      </Suspense>
    );
  return (
    <PersonHero
      title={text.account.title}
      lead={text.account.signIn}
      scene={student}
      note={text.person}
    >
      <Link
        className={buttonStyles({ variant: 'on-dark' })}
        // With the part of the page they came for, such as #story
        href={`/${locale}/signin?next=${encodeURIComponent(`/${locale}/me${location.hash}`)}`}
      >
        {text.links.signIn}
      </Link>
    </PersonHero>
  );
}
