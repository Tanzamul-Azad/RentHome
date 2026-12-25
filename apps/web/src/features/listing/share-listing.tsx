'use client';

import { lazy, Suspense, useRef, useState } from 'react';
import { Share2, X } from 'lucide-react';
import type { Dictionary } from '@/i18n/dictionary';

type Labels = Pick<
  Dictionary['detail'],
  'share' | 'close' | 'copied' | 'copy' | 'manual' | 'openShare'
>;

const ShareActions = lazy(() => import('./share-actions'));
export type ShareProps = { t: Labels; title: string };
export function ShareListing({ t, title }: ShareProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [url, setUrl] = useState('');
  return (
    <>
      <button
        type="button"
        aria-label={t.share}
        aria-haspopup="dialog"
        className="motion-press absolute top-3 right-16 z-10 grid size-11 place-items-center rounded-full bg-surface/95 text-ink shadow-rest"
        onClick={() => {
          // Only the public path, never filters, pending actions or a saved pair.
          setUrl(location.origin + location.pathname);
          ref.current?.showModal();
        }}
      >
        <Share2 className="size-5" aria-hidden="true" />
      </button>
      <dialog
        ref={ref}
        onClose={() => setUrl('')}
        aria-label={t.share}
        className="motion-dialog m-auto w-[min(28rem,100%-32px)] rounded-lg bg-surface p-5 text-ink shadow-float backdrop:bg-ink/50"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl">{t.share}</h2>
          <button
            type="button"
            className="grid size-11 place-items-center rounded-full bg-subtle"
            aria-label={t.close}
            onClick={() => ref.current?.close()}
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        {url && (
          <Suspense fallback={<div className="h-40 animate-pulse rounded-sm bg-subtle" />}>
            <ShareActions t={t} title={title} url={url} />
          </Suspense>
        )}
      </dialog>
    </>
  );
}
