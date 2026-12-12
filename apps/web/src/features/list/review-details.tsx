'use client';

import { useEffect, useState, useRef, useSyncExternalStore } from 'react';
import { Camera, Check, X } from 'lucide-react';
import { fill, formatNumber } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import { CheckRow } from '@renthome/ui/choice';
import { cn } from '@renthome/ui/cn';
import { saveDraft, useDraft } from './draft';
import type { ListText } from './list-steps';
import { PhotoGuide } from './photo-guide';

const field =
  'mt-2 block h-12 w-full min-w-0 rounded-sm border border-line-strong bg-surface px-3 text-base';
const maxPhotos = 15;
const minPhotos = 4;
const formats = ['image/jpeg', 'image/png', 'image/webp'];

// Keep real photos out of localStorage and the network. Only this tab can preview them.
const empty: File[] = [];
let photos = empty;
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
function update(next: File[]) {
  photos = next;
  listeners.forEach((notify) => notify());
}

function Preview({ file, alt }: { file: File; alt: string }) {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (image.current) image.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- the browser displays a local blob URL
    <img ref={image} alt={alt} className="aspect-[4/3] w-full rounded-md bg-subtle object-cover" />
  );
}

async function readable(file: File) {
  if (!formats.includes(file.type) || file.size > 8 * 1024 * 1024 || !file.size) return false;
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image.naturalWidth > 0;
  } catch {
    return false;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function ReviewDetails({ t, locale }: { t: ListText; locale: Locale }) {
  const r = t.list.review;
  const draft = useDraft();
  const items = useSyncExternalStore(
    subscribe,
    () => photos,
    () => empty,
  );
  const [error, setError] = useState(false);
  const [checking, setChecking] = useState(false);
  const number = (v: number) => formatNumber(v, locale);
  const add = async (files: File[]) => {
    setChecking(true);
    const next = items.slice();
    for (const file of files.slice(0, maxPhotos)) {
      if (next.length >= maxPhotos) break;
      if (
        !next.some((item) => item.name === file.name && item.size === file.size) &&
        (await readable(file))
      )
        next.push(file);
    }
    setError(next.length !== items.length + files.length);
    update(next);
    setChecking(false);
  };
  const pending = [
    ...(!draft.category || !draft.gender || !draft.block ? [t.list.stepNames.place] : []),
    ...(!draft.rent ? [t.list.cost.rent] : []),
    ...(items.length < minPhotos ? [r.photos] : []),
    ...(!draft.authority ? [r.right] : []),
    ...(!draft.available ? [r.date] : []),
  ];
  return (
    <div className="mt-10 grid gap-6 border-t border-line pt-8">
      <section aria-labelledby="draft-photos">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="draft-photos" className="text-2xl tracking-tight">
            {r.photos}
          </h2>
          <span className="text-sm tabular-nums text-navy" role="status">
            {fill(r.count, { n: number(items.length) })}
          </span>
        </div>
        <p id="photo-hint" className="mt-2 max-w-prose text-sm text-muted">
          {r.photoHint}
        </p>
        <details className="motion-reveal my-4 rounded-md bg-tint-sky px-5 open:pb-5">
          <summary className="min-h-12 cursor-pointer py-3 text-navy">
            {t.list.photos.title}
          </summary>
          <PhotoGuide photos={t.list.photos} compact />
        </details>
        <fieldset disabled={checking} aria-busy={checking}>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {items.map((file, i) => (
              <div key={file.name + '-' + file.size} className="motion-photo relative">
                <Preview file={file} alt={fill(r.image, { n: number(i + 1) })} />
                <button
                  type="button"
                  aria-label={fill(r.remove, { n: number(i + 1) })}
                  className="absolute top-1 right-1 grid size-11 place-items-center rounded-full bg-surface/95"
                  onClick={() => {
                    setError(false);
                    update(items.filter((f) => file !== f));
                  }}
                >
                  <X className="size-5" aria-hidden="true" />
                </button>
                {i === 0 ? (
                  <span className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-navy">
                    <Check className="size-4" aria-hidden="true" />
                    {r.cover}
                  </span>
                ) : (
                  <button
                    type="button"
                    className="min-h-11 text-sm text-navy underline"
                    onClick={() => update([file, ...items.filter((f) => f !== file)])}
                  >
                    {r.pick}
                  </button>
                )}
              </div>
            ))}
            {items.length < maxPhotos && (
              <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-md border border-dashed border-line-strong bg-subtle px-2 py-4 text-center text-sm text-navy has-focus-visible:outline-2">
                <Camera aria-hidden="true" />
                {r.add}
                <input
                  className="sr-only"
                  type="file"
                  multiple
                  accept={formats.join(',')}
                  aria-describedby="photo-hint"
                  onChange={(e) => {
                    const files = Array.from(e.currentTarget.files ?? []);
                    e.currentTarget.value = '';
                    void add(files);
                  }}
                />
              </label>
            )}
          </div>
        </fieldset>
        {error && (
          <p role="alert" className="mt-3 text-sm text-accent">
            {r.photoError}
          </p>
        )}
      </section>
      <div className="grid gap-6 md:grid-cols-2">
        <fieldset className="min-w-0 rounded-lg bg-tint-warm p-5">
          <legend className="float-left mb-3 w-full text-lg">{r.right}</legend>
          {(['owner', 'agent'] as const).map((option) => (
            <label
              key={option}
              className="clear-left flex min-h-12 cursor-pointer items-center gap-3"
            >
              <input
                type="radio"
                className="size-5 accent-navy"
                checked={draft.authority === option}
                name="authority"
                onChange={() => saveDraft({ authority: option })}
              />
              {r[option]}
            </label>
          ))}
          {draft.authority === 'agent' && (
            <p className="motion-feedback mt-3 text-sm text-navy">{r.permission}</p>
          )}
        </fieldset>
        <section className="min-w-0 rounded-lg bg-tint-mint p-5">
          <h2 className="mb-3 text-lg">{r.contact}</h2>
          <label className="mb-3 block text-sm">
            {r.date}
            <input
              type="date"
              name="available"
              className={field}
              value={draft.available}
              onChange={(e) => saveDraft({ available: e.target.value })}
            />
          </label>
          <CheckRow
            checked={draft.reveal}
            onChange={(reveal) => saveDraft({ reveal, ...(!reveal ? { call: '' } : {}) })}
          >
            {r.reveal}
          </CheckRow>
          {draft.reveal && (
            <label className="motion-feedback my-2 block text-sm">
              {r.call}
              <input
                type="time"
                name="call"
                className={field}
                value={draft.call}
                onChange={(e) => saveDraft({ call: e.target.value })}
              />
            </label>
          )}
          <CheckRow checked={draft.whatsapp} onChange={(whatsapp) => saveDraft({ whatsapp })}>
            {r.whatsapp}
          </CheckRow>
          <p className="mt-2 text-sm text-navy">{r.local}</p>
        </section>
      </div>
      <div
        className={cn('rounded-md p-5 text-navy', pending.length ? 'bg-tint-sky' : 'bg-tint-mint')}
      >
        <h2 className="text-lg">{r.prep}</h2>
        <p className="mt-1 text-sm">{pending.length ? r.later : r.ready}</p>
        {pending.length > 0 && (
          <ul className="mt-3 list-inside list-disc text-sm">
            {pending.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
