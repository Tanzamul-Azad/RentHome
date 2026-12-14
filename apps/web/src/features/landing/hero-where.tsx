'use client';

import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { LocateFixed } from 'lucide-react';
import type { Locale } from '@renthome/i18n/locales';

export interface HeroWhereText {
  place: string;
  near: string;
  outside: string;
  locate: string;
  locating: string;
  locatePrivacy: string;
  inside: string;
  away: string;
  locateFailed: string;
}

type Where =
  { state: 'idle' | 'locating' | 'failed' } | { state: 'found'; label: string; line: string };

const noSubscription = () => () => undefined;

/**
 * The hero caption's place line. It shows the pilot area until the visitor asks for their own
 * location; the position is turned into a neighbourhood name in the browser and never sent anywhere.
 * A visitor who already allowed location on this site sees it straight away on later visits.
 */
export function HeroWhere({
  locale,
  t,
  time,
  live,
}: {
  locale: Locale;
  t: HeroWhereText;
  time: ReactNode;
  live: ReactNode;
}) {
  const [where, setWhere] = useState<Where>({ state: 'idle' });
  const supported = useSyncExternalStore(
    noSubscription,
    () => 'geolocation' in navigator,
    () => false,
  );

  const locate = () => {
    setWhere({ state: 'locating' });
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        // Loaded only when someone asks, so the area table costs nothing on the first visit.
        const { describeWhere } = await import('./dhaka-places');
        setWhere({
          state: 'found',
          ...describeWhere([coords.longitude, coords.latitude], locale, t),
        });
      },
      () => setWhere({ state: 'failed' }),
      { enableHighAccuracy: false, maximumAge: 600_000, timeout: 10_000 },
    );
  };

  useEffect(() => {
    if (!('geolocation' in navigator)) return;
    navigator.permissions
      ?.query({ name: 'geolocation' })
      .then((status) => {
        if (status.state === 'granted') locate();
      })
      .catch(() => undefined);
    // Runs once on mount: `locate` only reads the text props, which don't change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <div className="dl-top">
        <span className="dl-place">{where.state === 'found' ? where.label : t.place}</span>
        {time}
      </div>
      {live}
      <div className="dl-where" aria-live="polite">
        {where.state === 'found' ? (
          <p>{where.line}</p>
        ) : where.state === 'failed' ? (
          <p>{t.locateFailed}</p>
        ) : supported ? (
          <button
            type="button"
            className="dl-locate"
            onClick={locate}
            disabled={where.state === 'locating'}
            aria-describedby="locatePrivacy"
          >
            <LocateFixed size={16} strokeWidth={1.75} aria-hidden="true" />
            {where.state === 'locating' ? t.locating : t.locate}
          </button>
        ) : null}
        <span id="locatePrivacy" className="sr-only">
          {t.locatePrivacy}
        </span>
      </div>
    </>
  );
}
