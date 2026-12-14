'use client';
import { useRef } from 'react';
import Link from 'next/link';
import { X } from 'lucide-react';
import type { Locale } from '@renthome/i18n/locales';
import { FillNodes } from '@/components/fill-nodes';
import type { AuthText } from './auth-text';

/** The terms and privacy line: the terms open as a page in a new tab, the privacy notes in a dialog. */
export function DemoNotes({ t, locale }: { t: AuthText; locale: Locale }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const s = t.start;
  const terms = (
    <Link
      href={`/${locale}/terms`}
      target="_blank"
      rel="noopener"
      className="inline-flex min-h-11 items-center text-navy underline underline-offset-4"
    >
      {s.termsLink}
    </Link>
  );
  const privacy = (
    <button
      type="button"
      aria-haspopup="dialog"
      className="min-h-11 text-navy underline underline-offset-4"
      onClick={() => dialog.current?.showModal()}
    >
      {s.privacyLink}
    </button>
  );
  return (
    <>
      <p className="mt-4 text-sm text-muted">
        <FillNodes text={s.terms} values={{ terms, privacy }} />
      </p>
      <dialog
        ref={dialog}
        aria-label={s.privacyLink}
        className="motion-dialog m-auto w-[min(28rem,100%-32px)] rounded-lg bg-surface p-6 text-ink shadow-float backdrop:bg-ink/50"
      >
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-xl first-letter:uppercase">{s.privacyLink}</h2>
          <button
            className="grid size-11 place-items-center rounded-full bg-subtle"
            aria-label={t.common.close}
            type="button"
            onClick={() => dialog.current?.close()}
          >
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <p className="mt-4 text-navy">{s.privacyNote}</p>
      </dialog>
    </>
  );
}
