'use client';
import { useRef, useState } from 'react';
import { X } from 'lucide-react';
import { FillNodes } from '@/components/fill-nodes';
import type { AuthText } from './auth-text';

export function DemoNotes({ t }: { t: AuthText }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [policy, setPolicy] = useState<'terms' | 'privacy'>('terms');
  const s = t.start;
  const trigger = (kind: typeof policy) => (
    <button
      type="button"
      aria-haspopup="dialog"
      className="min-h-11 text-navy underline underline-offset-4"
      onClick={() => {
        setPolicy(kind);
        dialog.current?.showModal();
      }}
    >
      {kind === 'terms' ? s.termsLink : s.privacyLink}
    </button>
  );
  return (
    <>
      <p className="mt-4 text-sm text-muted">
        <FillNodes
          text={s.terms}
          values={{ terms: trigger('terms'), privacy: trigger('privacy') }}
        />
      </p>
      <dialog
        ref={dialog}
        aria-label={policy === 'terms' ? s.termsLink : s.privacyLink}
        className="motion-dialog m-auto w-[min(28rem,100%-32px)] rounded-lg bg-surface p-6 text-ink shadow-float backdrop:bg-ink/50"
      >
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-xl">{policy === 'terms' ? s.termsLink : s.privacyLink}</h2>
          <button
            className="grid size-11 place-items-center rounded-full bg-subtle"
            aria-label={t.common.close}
            type="button"
            onClick={() => dialog.current?.close()}
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <p className="mt-4 text-navy">{policy === 'terms' ? s.termsNote : s.privacyNote}</p>
      </dialog>
    </>
  );
}
