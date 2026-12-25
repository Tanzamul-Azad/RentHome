'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { buttonStyles } from '@renthome/ui/button';
import { PersonHero } from '@/components/person-hero';
import owner from '@/images/scenes/owner.webp';
import { isStarted, useDraft, useMemoryOnlyDraft } from './draft';
import type { StepProps } from './step-types';
import { useHydrated } from './step-parts';

/** The end of the list flow: the place is with our team, saved to the account, or still a draft. */
export function DraftResult({
  locale,
  t,
  person,
}: Pick<StepProps, 'locale' | 't'> & { person: string }) {
  const draft = useDraft();
  const hydrated = useHydrated();
  const memoryOnly = useMemoryOnlyDraft();
  const result = useSearchParams().get('result');
  const done = t.list.done;
  const started = isStarted(draft);
  const places = { href: `/${locale}/host`, label: done.places };
  const { title, lead, go } =
    result === 'sent'
      ? { title: done.sentTitle, lead: done.sentBody, go: places }
      : result === 'saved'
        ? { title: done.savedTitle, lead: done.savedBody, go: places }
        : {
            title: hydrated && started && !memoryOnly ? done.title : done.draft,
            lead: memoryOnly ? t.list.memoryOnly : done.body,
            go: started
              ? { href: `/${locale}/list/review`, label: t.list.intro.resume }
              : { href: `/${locale}/list/place`, label: t.list.intro.start },
          };
  return (
    <PersonHero title={title} lead={lead} scene={owner} note={person}>
      <div className="flex flex-wrap gap-3">
        <Link href={go.href} className={buttonStyles({ variant: 'on-dark' })}>
          {go.label}
        </Link>
        <Link href={`/${locale}/search`} className={buttonStyles({ variant: 'on-photo' })}>
          {done.search}
        </Link>
      </div>
    </PersonHero>
  );
}
