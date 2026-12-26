import Link from 'next/link';
import { ArrowRight, X } from 'lucide-react';
import { fill } from '@findspace/i18n/format';
import { buttonStyles } from '@findspace/ui/button';
import { cn } from '@findspace/ui/cn';
import type { Dictionary } from '@/i18n/dictionary';
import { ListingPhoto } from '../listing/listing-photo';
import type { SavedPlace } from './saved-content';

interface CompareTrayProps {
  /** One or two places picked for comparing. */
  places: SavedPlace[];
  text: Dictionary['saved'];
  unavailable: string;
  href: string;
  onRemove: (id: string) => void;
}

/** Holds the places picked so far at the foot of the screen, with a frame for the one to come. */
export function CompareTray({ places, text, unavailable, href, onRemove }: CompareTrayProps) {
  return (
    <section
      aria-label={text.compare}
      className="motion-feedback sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 mx-auto mt-6 flex max-w-4xl flex-wrap items-center gap-2 rounded-lg bg-midnight p-2 text-on-midnight shadow-float md:flex-nowrap lg:bottom-5"
    >
      {places.map(({ listing, title, monthly }) => (
        <div
          key={listing.id}
          className="motion-feedback flex min-w-0 flex-1 basis-40 items-center gap-3 rounded-md bg-midnight-2 p-1.5"
        >
          <span className="relative size-14 shrink-0 overflow-hidden rounded-sm max-sm:hidden">
            <ListingPhoto src={listing.photoUrl} alt="" unavailable={unavailable} sizes="56px" />
          </span>
          <p className="min-w-0 grow text-[15px] leading-snug max-sm:pl-2">
            <span className="block truncate">{title}</span>
            <span className="block text-on-midnight-muted tabular-nums">{monthly}</span>
          </p>
          <button
            type="button"
            className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-midnight"
            aria-label={fill(text.takeOut, { place: title })}
            onClick={() => onRemove(listing.id)}
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
      ))}
      {places.length === 2 ? (
        <Link
          className={cn(buttonStyles({ variant: 'on-dark' }), 'max-sm:w-full')}
          href={href}
          transitionTypes={['nav-forward']}
        >
          {text.compare}
          <ArrowRight aria-hidden="true" />
        </Link>
      ) : (
        <p className="grid min-h-17 min-w-0 flex-1 basis-40 place-items-center rounded-md border border-dashed border-on-midnight-muted/60 px-4 text-[15px] text-on-midnight-muted">
          {text.emptySlot}
        </p>
      )}
    </section>
  );
}
