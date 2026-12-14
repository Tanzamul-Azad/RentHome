'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { fill, formatAgo, formatNumber } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import { api, type Schema } from '@/lib/api';

export interface HeroLiveText {
  vacantNow: string;
  lastConfirmed: string;
  noneNow: string;
}

interface Snapshot {
  total: number;
  /** When the freshest place was last confirmed vacant; null when nothing is vacant. */
  confirmedAt: string | null;
}

/** Hand-written instead of Zod, so the landing's first load stays small. */
const SnapshotSchema: Schema<Snapshot> = {
  safeParse(value) {
    const body = value as { total?: unknown; results?: { confirmedAt?: unknown }[] } | null;
    const at = body?.results?.[0]?.confirmedAt;
    if (typeof body?.total !== 'number') return { success: false };
    return {
      success: true,
      data: { total: body.total, confirmedAt: typeof at === 'string' ? at : null },
    };
  },
};

const pollEvery = 60_000;

/**
 * The hero widget's live lines: how many places are vacant and when the freshest one was last
 * confirmed. It asks the API again every minute while the tab is visible, and the "ago" text
 * moves on with the clock in between.
 */
export function HeroLive({
  locale,
  t,
  initial,
  initialAgo,
}: {
  locale: Locale;
  t: HeroLiveText;
  initial: Snapshot;
  /** The server's "3 hours ago", shown until the first minute passes: browsers word it differently. */
  initialAgo: string;
}) {
  const [snapshot, setSnapshot] = useState(initial);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const refresh = async () => {
      setNow(Date.now());
      if (document.visibilityState !== 'visible') return;
      try {
        setSnapshot(await api('/v1/listings?limit=1', { schema: SnapshotSchema }));
      } catch {
        // Keep the last good numbers; the next minute tries again.
      }
    };
    const timer = setInterval(refresh, pollEvery);
    return () => clearInterval(timer);
  }, []);

  if (snapshot.total === 0 || !snapshot.confirmedAt) {
    return <p className="dl-live">{t.noneNow}</p>;
  }
  return (
    <Link href={`/${locale}/search`} className="dl-live">
      <span className="dl-count">
        <i className="dl-dot" aria-hidden="true" />
        {fill(t.vacantNow, { n: formatNumber(snapshot.total, locale) })}
      </span>
      <span className="dl-ago">
        {fill(t.lastConfirmed, {
          ago:
            now === null
              ? initialAgo
              : formatAgo(new Date(snapshot.confirmedAt), new Date(now), locale),
        })}
      </span>
    </Link>
  );
}
