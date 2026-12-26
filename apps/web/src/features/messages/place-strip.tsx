import Link from 'next/link';
import type { Thread } from '@findspace/contracts';
import { ChevronRight } from 'lucide-react';
import type { Locale } from '@findspace/i18n/locales';
import { ListingPhoto } from '@/features/listing/listing-photo';
import { samplePhoto } from '@/features/listing/sample-photo';

/** Under the name on a phone, where the place pane has no room: the place, one tap from its page. */
export function PlaceStrip({
  place,
  name,
  seePlace,
  locale,
}: {
  place: Thread['place'];
  name: string;
  seePlace: string;
  locale: Locale;
}) {
  const inside = (
    <>
      <span className="relative h-9 w-12 shrink-0 overflow-hidden rounded-xs bg-tint-mist">
        {place.photoUrl && (
          <ListingPhoto src={samplePhoto(place.photoUrl)} alt="" unavailable="" sizes="48px" />
        )}
      </span>
      <span className="min-w-0 flex-1 truncate text-[15px] text-ink">{name}</span>
    </>
  );
  const look =
    'flex min-h-13 shrink-0 items-center gap-3 border-b border-line px-3 sm:hidden [@media(max-height:560px)]:hidden';
  if (!place.shown) return <p className={look}>{inside}</p>;
  return (
    <Link href={`/${locale}/listing/${place.id}`} className={look}>
      {inside}
      <span className="inline-flex shrink-0 items-center gap-0.5 text-sm font-medium text-navy">
        {seePlace}
        <ChevronRight aria-hidden="true" className="size-4" />
      </span>
    </Link>
  );
}
