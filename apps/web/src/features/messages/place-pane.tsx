import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Thread } from '@findspace/contracts';
import { ArrowUpRight, Check } from 'lucide-react';
import { fill, formatYear } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { HomeIcon } from '@/components/home-icons';
import { ProfileAvatar } from '@/components/profile-avatar';
import { ListingPhoto } from '@/features/listing/listing-photo';
import { samplePhoto } from '@/features/listing/sample-photo';
import type { Dictionary } from '@/i18n/dictionary';

/** Beside a conversation on a wide screen: the place it is about, who it is with, what to do next. */
export function PlacePane({
  thread,
  name,
  children,
  locale,
  t,
}: {
  thread: Thread;
  name: string;
  /** The next step: plan a visit, or write on WhatsApp. */
  children: ReactNode;
  locale: Locale;
  t: Dictionary['messages'];
}) {
  const { place, with: other } = thread;
  const person = other?.firstName[locale] ?? null;
  return (
    <aside
      aria-label={name}
      className="relative isolate hidden min-h-0 flex-col overflow-y-auto border-l border-line bg-linear-to-b from-tint-sky from-40% to-surface [scrollbar-width:thin] xl:flex"
    >
      <div className="photo-melt relative -z-1 aspect-[5/4] shrink-0 overflow-hidden bg-tint-mist">
        {place.photoUrl && (
          <ListingPhoto src={samplePhoto(place.photoUrl)} alt="" unavailable="" sizes="340px" />
        )}
      </div>
      <div className="-mt-9 flex flex-1 flex-col px-5 pb-5">
        <p className="flex items-center gap-2 text-xl leading-snug tracking-[-0.02em] text-ink">
          {place.category && <HomeIcon name={place.category} className="size-6 text-navy" />}
          {name}
        </p>
        {place.shown && (
          <Link
            href={`/${locale}/listing/${place.id}`}
            className="inline-flex min-h-11 items-center gap-1 self-start text-sm font-medium text-navy underline underline-offset-4"
          >
            {t.seePlace}
            <ArrowUpRight aria-hidden="true" className="size-4" />
          </Link>
        )}
        {other && (
          <div className="mt-2 flex items-center gap-3 border-t border-line pt-4">
            <span className="size-11 shrink-0">
              <ProfileAvatar name={person} path={other.avatarPath} />
            </span>
            <p className="text-[15px] font-medium text-ink">
              {person}
              <span className="block text-[13px] font-normal text-muted">
                {fill(t.since, { year: formatYear(other.sinceYear, locale) })}
              </span>
            </p>
          </div>
        )}
        <div className="mt-4 grid gap-2">{children}</div>
        <div className="mt-auto pt-5">
          <div className="rounded-md bg-midnight p-4 text-on-midnight">
            <p className="text-[15px] font-medium">{t.safe.title}</p>
            <ul className="mt-2.5 grid gap-2 text-sm text-on-midnight-muted">
              {t.safe.steps.map((step) => (
                <li key={step} className="flex gap-2">
                  <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-sun" />
                  {step}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </aside>
  );
}
