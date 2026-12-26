'use client';

import { useEffect, useRef } from 'react';
import { Camera, Plus, Star, X } from 'lucide-react';
import type { PhotoKind } from '@findspace/contracts';
import { fill, formatNumber } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { cn } from '@findspace/ui/cn';
import { photoFormats } from './prepare-photo';
import type { ListText } from './step-types';
import { maxPhotos, type PlacePhoto, type usePlacePhotos } from './use-place-photos';

// In the order renters look: where they would sleep, what they would share, then the building.
const slots: PhotoKind[] = ['room', 'common', 'building', 'view'];

const frame =
  'relative flex size-full cursor-pointer flex-col rounded-lg border border-dashed border-line-strong bg-surface p-4 text-navy hover:border-navy has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-navy';

/** Shows a photo that is still on this device, or its uploaded copy. */
export function PlacePhotoImage({
  photo,
  alt,
  className,
}: {
  photo: PlacePhoto;
  alt: string;
  className: string;
}) {
  const image = useRef<HTMLImageElement>(null);
  const source = photo.saved === null ? photo.data : photo.url;
  useEffect(() => {
    const target = image.current;
    if (!target) return;
    if (typeof source === 'string') {
      target.src = source;
      return;
    }
    const url = URL.createObjectURL(source);
    target.src = url;
    return () => URL.revokeObjectURL(url);
  }, [source]);
  // eslint-disable-next-line @next/next/no-img-element -- a blob on this device, or one small upload
  return <img ref={image} alt={alt} className={cn('bg-subtle object-cover', className)} />;
}

/**
 * The photos as the place's own gallery: the cover large, the rest beside it, and an empty frame
 * for each thing renters ask about that has no photo yet.
 */
export function PhotoSlots({
  t,
  locale,
  source,
}: {
  t: ListText;
  locale: Locale;
  source: ReturnType<typeof usePlacePhotos>;
}) {
  const r = t.list.review;
  const kinds = t.list.photos.slots;
  const { photos, busy, problem } = source;
  const number = (value: number) => formatNumber(value, locale);
  const shown = slots.filter((kind) => photos.some((photo) => photo.kind === kind));
  const empty = slots.filter((kind) => !shown.includes(kind));
  const room = photos.length < maxPhotos;

  const picker = (kind: PhotoKind) => (
    <input
      className="sr-only"
      type="file"
      multiple
      disabled={busy}
      accept={photoFormats.join(',')}
      aria-label={fill(r.addTo, { kind: kinds[kind].title })}
      onChange={(event) => {
        const files = Array.from(event.currentTarget.files ?? []);
        event.currentTarget.value = '';
        void source.add(files, kind);
      }}
    />
  );
  return (
    <section aria-labelledby="place-photos">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="place-photos" className="text-[1.375rem] tracking-[-0.02em]">
          {r.photos}
        </h2>
        <p role="status" className="text-[15px] text-muted tabular-nums">
          {busy
            ? r.photosBusy
            : fill(r.count, { n: number(photos.length), total: number(maxPhotos) })}
        </p>
      </div>
      <p className="mt-1 max-w-prose text-[15px] text-muted">{r.photoHint}</p>

      <ul className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4" aria-busy={busy}>
        {photos.map((photo, i) => (
          <li
            key={photo.id}
            className={cn(
              'motion-photo relative aspect-square overflow-hidden rounded-lg',
              i === 0 && 'col-span-2 row-span-2',
            )}
          >
            <PlacePhotoImage
              photo={photo}
              alt={fill(r.image, { n: number(i + 1) })}
              className="size-full"
            />
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-midnight/85 to-transparent"
            />
            <button
              type="button"
              disabled={busy}
              aria-label={fill(r.remove, { n: number(i + 1) })}
              className="absolute top-1.5 right-1.5 grid size-11 place-items-center rounded-full bg-surface/95 hover:bg-surface"
              onClick={() => source.remove(photo)}
            >
              <X className="size-5" aria-hidden="true" />
            </button>
            <div className="absolute inset-x-3 bottom-1 text-[15px] text-canvas">
              {i === 0 ? (
                <span className="flex min-h-11 flex-wrap items-center gap-x-2">
                  <Star className="size-4 fill-current" aria-hidden="true" />
                  <span className="font-medium">{r.cover}</span>
                  <span>{kinds[photo.kind].title}</span>
                </span>
              ) : source.canCover(photo) ? (
                <button
                  type="button"
                  disabled={busy}
                  aria-label={fill(r.pickNumber, { n: number(i + 1) })}
                  className="min-h-11 text-left font-medium underline underline-offset-4"
                  onClick={() => source.cover(photo)}
                >
                  {r.pick}
                </button>
              ) : (
                <span className="flex min-h-11 items-center">{kinds[photo.kind].title}</span>
              )}
            </div>
          </li>
        ))}
        {room &&
          empty.map((kind, i) => {
            const large = photos.length === 0 && i === 0;
            return (
              <li key={kind} className={cn('aspect-square', large && 'col-span-2 row-span-2')}>
                <label className={cn(frame, large && 'md:p-6', busy && 'opacity-50')}>
                  <Camera
                    aria-hidden="true"
                    className={large ? 'size-9' : 'size-6'}
                    strokeWidth={1.5}
                  />
                  <span className="mt-auto">
                    <span className={cn('block font-medium', large ? 'text-xl' : 'text-[15px]')}>
                      {kinds[kind].title}
                    </span>
                    <span
                      className={cn(
                        'mt-0.5 block text-muted',
                        large ? 'text-[15px]' : 'text-[13px]',
                      )}
                    >
                      {kinds[kind].body}
                    </span>
                  </span>
                  {picker(kind)}
                </label>
              </li>
            );
          })}
        {photos.length === 0 && (
          <li className="flex aspect-square flex-col justify-end rounded-lg bg-tint-mint p-4 text-[15px]">
            {r.photoLater}
          </li>
        )}
      </ul>

      {room && shown.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[15px]">
          <span className="mr-1 text-muted">{r.addMore}</span>
          {shown.map((kind) => (
            <label
              key={kind}
              className={cn(
                'inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-4 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-navy',
                busy ? 'opacity-50' : 'cursor-pointer hover:border-ink',
              )}
            >
              <Plus aria-hidden="true" className="size-4" />
              {kinds[kind].title}
              {picker(kind)}
            </label>
          ))}
        </div>
      )}
      {problem && (
        <p role="alert" className="mt-3 text-[15px] text-accent">
          {problem === 'unusable'
            ? r.photoError
            : problem === 'network'
              ? r.photoNetwork
              : r.photoLoad}{' '}
          {problem === 'load' && (
            <button
              type="button"
              className="min-h-11 font-medium underline underline-offset-4"
              onClick={source.retry}
            >
              {r.photoRetry}
            </button>
          )}
        </p>
      )}
    </section>
  );
}
