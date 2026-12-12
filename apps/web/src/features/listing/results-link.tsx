'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

/** Prefer the actual history entry to restore scroll. New tabs can follow the same results URL. */
export function ResultsLink({ href, label }: { href: string; label: string }) {
  const router = useRouter();
  return (
    <Link
      href={href}
      transitionTypes={['nav-back']}
      onNavigate={(event) => {
        const { navigation } = window as Window & {
          navigation?: { currentEntry: { index: number }; entries(): { url: string | null }[] };
        };
        const previous = navigation?.entries()[navigation.currentEntry.index - 1]?.url;
        if (previous === new URL(href, location.origin).href) {
          event.preventDefault();
          router.back();
        }
      }}
      className="inline-flex min-h-11 items-center gap-2 py-2 text-sm text-muted hover:text-ink"
    >
      <ArrowLeft aria-hidden="true" className="size-4" strokeWidth={1.75} />
      {label}
    </Link>
  );
}
