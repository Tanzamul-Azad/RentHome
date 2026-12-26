'use client';

import { useSyncExternalStore } from 'react';
import { useParams, usePathname } from 'next/navigation';
import bn from '@findspace/i18n/messages/error.bn';
import en from '@findspace/i18n/messages/error.en';

function subscribe(update: () => void) {
  window.addEventListener('online', update);
  window.addEventListener('offline', update);
  return () => {
    window.removeEventListener('online', update);
    window.removeEventListener('offline', update);
  };
}

/** Keep recovery usable even when another route chunk failed to load. */
export function ErrorView({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  const { lang } = useParams<{ lang: string }>();
  const t = lang === 'bn' ? bn : en;
  const search = usePathname() === `/${lang}/search`;
  const online = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
  return (
    <main id="main" className="mx-auto w-[min(640px,100%-48px)] py-24">
      <h1 className="text-2xl tracking-[-0.02em]">{search ? t.search : t.page}</h1>
      <p role="status" className="mt-2 text-muted">
        {online ? t.body : t.offline}
      </p>
      {error.digest && (
        <p className="mt-2 text-sm break-all text-muted">
          {t.reference} <bdi>{error.digest}</bdi>
        </p>
      )}
      <div className="mt-6 flex flex-wrap items-center gap-5">
        <button
          type="button"
          onClick={retry}
          className="motion-press h-12 rounded-sm bg-navy px-6 text-[15px] font-medium text-canvas hover:bg-ink"
        >
          {t.retry}
        </button>
        <a href={`/${lang}`} className="inline-flex min-h-11 items-center text-navy underline">
          {t.home}
        </a>
      </div>
    </main>
  );
}
