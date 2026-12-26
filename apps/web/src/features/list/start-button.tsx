'use client';

import Link from 'next/link';
import type { Locale } from '@findspace/i18n/locales';
import { isStarted, useDraft } from './draft';

const primaryButton =
  'inline-flex h-12 items-center justify-center rounded-sm bg-navy px-6 text-[15px] font-medium text-canvas hover:bg-ink';

/** On the intro page: "Start", or "Continue your draft" when one is saved on this device. */
export function StartButton({
  locale,
  start,
  resume,
  className = primaryButton,
}: {
  locale: Locale;
  start: string;
  resume: string;
  /** Another look, for example a light button on a midnight band. */
  className?: string;
}) {
  const draft = useDraft();
  const started = isStarted(draft);
  return (
    <Link
      href={`/${locale}/list/${started ? draft.resume : 'place'}`}
      transitionTypes={['nav-forward']}
      className={className}
    >
      {started ? resume : start}
    </Link>
  );
}
