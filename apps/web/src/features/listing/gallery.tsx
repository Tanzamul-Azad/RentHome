'use client';

import { useRef, useState, ViewTransition, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Images, X } from 'lucide-react';
import { fill, formatNumber } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { cn } from '@findspace/ui/cn';
import { ListingPhoto } from './listing-photo';

export interface GalleryPhoto {
  url: string;
  kind: string;
}

interface GalleryProps {
  /** Buttons over the photos: share and save. */
  children: ReactNode;
  /** The place's headline, on the cover and moving with it. */
  headline: ReactNode;
  /** Shared with the search card's photo, so the cover grows from the card into this page. */
  morphName: string;
  photos: GalleryPhoto[];
  /** "Photo {n} of {total}" with the total already filled in. */
  photoOf: string;
  locale: Locale;
  prevLabel: string;
  nextLabel: string;
  unavailable: string;
  expandLabel: string;
  allLabel: string;
  closeLabel: string;
}

const roundButton =
  'motion-press absolute top-1/2 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-canvas/90 text-ink shadow-rest backdrop-blur-sm disabled:invisible';

/** Swipe on touch, arrows and thumbnails with a mouse or keyboard. Scroll snap does the work. */
export function Gallery({
  children,
  headline,
  morphName,
  photos,
  photoOf,
  locale,
  prevLabel,
  nextLabel,
  unavailable,
  expandLabel,
  allLabel,
  closeLabel,
}: GalleryProps) {
  const label = (index: number) => fill(photoOf, { n: formatNumber(index + 1, locale) });
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const viewer = useRef<HTMLDialogElement>(null);
  const [zoom, setZoom] = useState<number | null>(null);
  const full = zoom === null ? null : photos[zoom];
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
    if (el?.clientWidth)
      setCurrent(
        Math.max(0, Math.min(photos.length - 1, Math.round(el.scrollLeft / el.clientWidth))),
      );
  };

  const open = (index: number) => {
    setZoom(index);
    viewer.current?.showModal();
  };
  const previews = photos
    .map((photo, index) => ({ ...photo, index }))
    .filter(({ index }) => index !== current)
    .slice(0, 4);
  const count = previews.length;
  return (
    <div
      className={cn(
        'grid gap-1.5 overflow-hidden rounded-lg',
        count > 0 && (count <= 2 ? 'md:grid-cols-[2fr_1fr]' : 'md:grid-cols-[3fr_2fr]'),
      )}
    >
      <div className="relative min-w-0 overflow-hidden bg-subtle">
        <ul
          ref={track}
          tabIndex={photos.length > 1 ? 0 : undefined}
          onScroll={onScroll}
          className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {photos.map((photo, i) => {
            const image = (
              <ListingPhoto
                src={photo.url}
                alt={photo.kind}
                unavailable={unavailable}
                sizes={
                  count
                    ? '(min-width: 1024px) 42vw, (min-width: 768px) 66vw, 100vw'
                    : '(min-width: 1024px) 65vw, 100vw'
                }
                priority={i === 0}
              />
            );
            return (
              <li
                key={`${i}-${photo.url}`}
                aria-label={label(i)}
                className={cn(
                  'relative aspect-[4/3] w-full shrink-0 snap-center lg:max-xl:aspect-square',
                  count === 0 && 'md:aspect-[16/9]',
                )}
              >
                <button
                  type="button"
                  className="absolute inset-0 cursor-zoom-in focus-visible:-outline-offset-4"
                  tabIndex={i === current ? 0 : -1}
                  aria-label={`${photo.kind} · ${label(i)}`}
                  aria-haspopup="dialog"
                  onClick={() => open(i)}
                >
                  {i === 0 ? (
                    <ViewTransition name={morphName} share="morph" default="none">
                      <div className="absolute inset-0">{image}</div>
                    </ViewTransition>
                  ) : (
                    image
                  )}
                </button>
                {i === 0 && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-linear-to-t from-midnight/88 via-midnight/75 to-transparent px-4 pt-20 pb-4 text-on-midnight md:px-6 md:pb-6">
                    {headline}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {children}
        <button
          type="button"
          aria-haspopup="dialog"
          className="motion-press absolute top-3 left-3 flex h-11 items-center gap-2 rounded-full bg-midnight/85 px-4 text-sm text-on-midnight tabular-nums md:top-auto md:right-3 md:bottom-3 md:left-auto"
          aria-label={`${formatNumber(current + 1, locale)}/${formatNumber(photos.length, locale)} · ${allLabel}`}
          onClick={() => open(current)}
        >
          <Images className="size-4" aria-hidden="true" strokeWidth={1.75} />
          {formatNumber(current + 1, locale)}/{formatNumber(photos.length, locale)}
        </button>
        <dialog
          ref={viewer}
          aria-label={expandLabel}
          className="photo-viewer m-auto h-dvh max-h-none w-screen max-w-none bg-midnight text-on-midnight backdrop:bg-midnight"
          onClose={() => {
            if (zoom !== null) show(zoom);
            setZoom(null);
          }}
          onKeyDown={(e) => {
            if (zoom === null) return;
            if (e.key === 'ArrowLeft') setZoom(Math.max(0, zoom - 1));
            if (e.key === 'ArrowRight') setZoom(Math.min(photos.length - 1, zoom + 1));
          }}
        >
          <div className="flex h-full flex-col p-3 pb-[max(1rem,env(safe-area-inset-bottom))] md:p-6">
            <button
              type="button"
              aria-label={closeLabel}
              className="mb-3 grid size-12 shrink-0 place-items-center self-end rounded-full bg-midnight-2"
              onClick={() => viewer.current?.close()}
            >
              <X aria-hidden="true" />
            </button>
            {full && zoom !== null && (
              <>
                <div
                  key={zoom}
                  className="motion-photo relative min-h-0 flex-1 touch-pan-y touch-pinch-zoom"
                  onTouchStart={({ touches }) => {
                    const first = touches[0];
                    swipe.current =
                      first && touches.length === 1 ? { x: first.clientX, y: first.clientY } : null;
                  }}
                  onTouchEnd={({ changedTouches }) => {
                    const from = swipe.current;
                    swipe.current = null;
                    const to = changedTouches[0];
                    if (!from || !to) return;
                    const dx = to.clientX - from.x;
                    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(to.clientY - from.y)) return;
                    setZoom(Math.max(0, Math.min(photos.length - 1, zoom - Math.sign(dx))));
                  }}
                >
                  <ListingPhoto
                    src={full.url}
                    alt={full.kind}
                    sizes="100vw"
                    unavailable={unavailable}
                    contain
                  />
                </div>
                <div className="mx-auto mt-3 flex w-full max-w-lg items-center justify-between gap-2">
                  <button
                    type="button"
                    aria-label={prevLabel}
                    disabled={!zoom}
                    className="motion-press grid size-12 shrink-0 place-items-center rounded-full bg-midnight-2 disabled:opacity-40"
                    onClick={() => setZoom(zoom - 1)}
                  >
                    <ChevronLeft aria-hidden="true" />
                  </button>
                  <p role="status" className="text-center text-sm">
                    {full.kind} · {label(zoom)}
                  </p>
                  <button
                    type="button"
                    aria-label={nextLabel}
                    disabled={zoom === photos.length - 1}
                    className="motion-press grid size-12 shrink-0 place-items-center rounded-full bg-midnight-2 disabled:opacity-40"
                    onClick={() => setZoom(zoom + 1)}
                  >
                    <ChevronRight aria-hidden="true" />
                  </button>
                </div>
              </>
            )}
          </div>
        </dialog>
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
          </>
        )}
        {/* The cover has the headline; the other photos say what they show. */}
        <p
          aria-live="polite"
          aria-atomic="true"
          className={cn(
            current === 0
              ? 'sr-only'
              : 'pointer-events-none absolute bottom-4 left-4 rounded-full bg-midnight/85 px-3 py-1.5 text-[13px] text-on-midnight',
          )}
        >
          {photos[current]?.kind}
          <span className="sr-only"> · {label(current)}</span>
        </p>
      </div>
      {count > 0 && (
        <div
          className={cn(
            'hidden min-w-0 gap-1.5 md:grid',
            count > 1 && 'grid-rows-2',
            count > 2 && 'grid-cols-2',
          )}
        >
          {previews.map((photo, i) => (
            <button
              key={i}
              type="button"
              onClick={() => open(photo.index)}
              aria-label={`${photo.kind} · ${label(photo.index)}`}
              aria-haspopup="dialog"
              className={cn(
                'relative min-h-0 cursor-zoom-in overflow-hidden bg-subtle focus-visible:-outline-offset-4',
                count === 3 && i === 0 && 'col-span-2',
              )}
            >
              <ListingPhoto
                src={photo.url}
                alt={photo.kind}
                unavailable={unavailable}
                sizes="(min-width: 1024px) 24vw, 40vw"
              />
              <span className="absolute bottom-2 left-2 rounded-xs bg-midnight/85 px-2 py-1 text-xs text-on-midnight">
                {photo.kind}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
