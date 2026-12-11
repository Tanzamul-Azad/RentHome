'use client';

import Image from 'next/image';
import { useRef, useState, ViewTransition } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { fill, formatNumber } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import { cn } from '@renthome/ui/cn';

export interface GalleryPhoto {
  url: string;
  alt: string;
}

interface GalleryProps {
  /** Shared with the search card's photo, so the cover grows from the card into this page. */
  morphName: string;
  photos: GalleryPhoto[];
  /** "Photo {n} of {total}" with the total already filled in. */
  photoOf: string;
  locale: Locale;
  prevLabel: string;
  nextLabel: string;
}

const roundButton =
  'absolute top-1/2 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full bg-canvas/90 text-ink shadow-rest backdrop-blur-sm disabled:opacity-0 md:inline-flex';

/** Swipe on touch, arrows and thumbnails with a mouse or keyboard. Scroll snap does the work. */
export function Gallery({
  morphName,
  photos,
  photoOf,
  locale,
  prevLabel,
  nextLabel,
}: GalleryProps) {
  const label = (index: number) => fill(photoOf, { n: formatNumber(index + 1, locale) });
  const track = useRef<HTMLUListElement>(null);
  const [current, setCurrent] = useState(0);

  const show = (index: number) => {
    const el = track.current;
    if (!el) return;
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: index * el.clientWidth, behavior: smooth ? 'smooth' : 'auto' });
  };

  const onScroll = () => {
    const el = track.current;
    if (el) setCurrent(Math.round(el.scrollLeft / el.clientWidth));
  };

  return (
    <div>
      <div className="relative overflow-hidden rounded-lg bg-subtle">
        <ul
          ref={track}
          onScroll={onScroll}
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {photos.map((photo, i) => {
            const image = (
              <Image
                src={photo.url}
                alt={photo.alt}
                fill
                sizes="(min-width: 1024px) 60vw, 100vw"
                priority={i === 0}
                className="object-cover"
              />
            );
            return (
              <li
                key={`${i}-${photo.url}`}
                aria-label={label(i)}
                className="relative aspect-[4/3] w-full shrink-0 snap-center md:aspect-[16/10]"
              >
                {i === 0 ? (
                  <ViewTransition name={morphName} share="morph" default="none">
                    <div className="absolute inset-0">{image}</div>
                  </ViewTransition>
                ) : (
                  image
                )}
              </li>
            );
          })}
        </ul>
        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => show(current - 1)}
              disabled={current === 0}
              aria-label={prevLabel}
              className={cn(roundButton, 'left-3')}
            >
              <ChevronLeft aria-hidden="true" className="size-5" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => show(current + 1)}
              disabled={current === photos.length - 1}
              aria-label={nextLabel}
              className={cn(roundButton, 'right-3')}
            >
              <ChevronRight aria-hidden="true" className="size-5" strokeWidth={1.75} />
            </button>
            <p
              aria-live="polite"
              className="absolute bottom-3 left-3 rounded-full bg-ink/75 px-3 py-1 text-[13px] text-canvas tabular-nums"
            >
              {label(current)}
            </p>
          </>
        )}
      </div>
      {photos.length > 1 && (
        <ul className="mt-3 hidden gap-2 md:flex">
          {photos.map((photo, i) => (
            <li key={`${i}-${photo.url}`}>
              <button
                type="button"
                onClick={() => show(i)}
                aria-label={label(i)}
                aria-current={i === current}
                className="relative block h-16 w-24 overflow-hidden rounded-sm border-2 border-transparent opacity-70 hover:opacity-100 aria-[current=true]:border-navy aria-[current=true]:opacity-100"
              >
                <Image src={photo.url} alt="" fill sizes="96px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
