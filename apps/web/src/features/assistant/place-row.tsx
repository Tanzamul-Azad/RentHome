import Link from 'next/link';
import { costOf, placeName, type ListingCard } from '@findspace/contracts';
import { fill, formatAgo } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { formatTotal } from '@/features/listing/format-total';
import { ListingPhoto } from '@/features/listing/listing-photo';
import { samplePhoto } from '@/features/listing/sample-photo';
import { SaveButton } from '@/features/saved/save-button';
import type { AssistantText } from './text';

interface PlaceRowProps {
  place: ListingCard;
  locale: Locale;
  text: AssistantText['core'];
  now: Date;
  onOpen: () => void;
}

/** A home in an answer: its photo, full monthly cost, and when it was last confirmed vacant. */
export function PlaceRow({ place, locale, text, now, onOpen }: PlaceRowProps) {
  const t = text.listing;
  const cost = costOf(place);
  const title = fill(t.categoryIn, {
    category: t.category[place.category],
    block: placeName(place.block, locale),
  });
  return (
    <li className="relative flex items-center gap-3 rounded-md border border-line bg-surface p-2 pr-1 hover:border-navy has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-navy">
      <span className="relative size-20 shrink-0 max-[359px]:size-16 overflow-hidden rounded-sm bg-tint-mist">
        <ListingPhoto src={samplePhoto(place.photoUrl)} alt="" unavailable="" sizes="96px" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-lg leading-6 tracking-[-0.02em] tabular-nums max-lg:flex max-lg:flex-wrap max-lg:items-baseline max-lg:gap-x-1.5">
          {formatTotal(cost.monthly, cost.monthlyIsPartial, locale, t.from)}
          <span className="text-sm tracking-normal text-muted lg:ml-1">{t.perMonth}</span>
        </span>
        <Link
          href={`/${locale}/listing/${place.id}`}
          onClick={onOpen}
          className="block truncate text-[15px] outline-none after:absolute after:inset-0"
        >
          {title}
        </Link>
        <span className="mt-0.5 flex items-center gap-1.5 text-[13px] text-fresh-ink">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-fresh-dot" />
          {fill(t.confirmed, { ago: formatAgo(new Date(place.confirmedAt), now, locale) })}
        </span>
      </span>
      <SaveButton
        id={place.id}
        place={title}
        t={text.search.save}
        plain
        className="relative shrink-0"
      />
    </li>
  );
}
