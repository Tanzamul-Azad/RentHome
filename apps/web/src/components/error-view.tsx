'use client';

import { useParams } from 'next/navigation';
import bn from '@renthome/i18n/messages/error.bn';
import en from '@renthome/i18n/messages/error.en';

/** Shared error boundary body. Loads only the small error dictionary, so the boundary stays light. */
export function ErrorView({ scope, retry }: { scope: 'page' | 'search'; retry: () => void }) {
  const { lang } = useParams<{ lang: string }>();
  const t = (lang === 'en' ? en : bn)[scope];
  return (
    <main id="main" className="mx-auto w-[min(640px,100%-48px)] py-24">
      <h1 className="text-2xl tracking-[-0.02em]">{t.title}</h1>
      <p className="mt-2 text-muted">{t.body}</p>
      <button
        type="button"
        onClick={retry}
        className="mt-6 inline-flex h-12 items-center rounded-sm bg-navy px-6 text-[15px] font-medium text-canvas hover:bg-ink"
      >
        {t.retry}
      </button>
    </main>
  );
}
