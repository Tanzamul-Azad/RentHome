'use client';

import Link from 'next/link';
import { Suspense, use, useEffect, useRef, useState } from 'react';
import { ChevronDown, LocateFixed, MapPin } from 'lucide-react';
import { fill, formatAgo, formatDhakaTime, formatKm, formatNumber } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import type { LandingDictionary } from '@/i18n/dictionary';
import {
  neighbourhood,
  vacantAround,
  type BlockTable,
  type NamedPlace,
  type Point,
  type VacantBlock,
} from './near';
import { useVacantBlocks } from './use-vacant-blocks';

type LiveText = LandingDictionary['landing']['hero']['live'];

/** Where to count from: a neighbourhood the visitor picked, or their device's position. */
interface Spot {
  at: Point;
  /** null when the position is too far from every neighbourhood we can name. */
  name: string | null;
  picked: boolean;
}

/** A position vaguer than this could be anywhere in the city, so it is not used. */
const ROUGH_METRES = 4000;
const REMEMBERED = 'bharaghor.near.v1';
/** Set once the browser has asked on arrival, so a dismissed question is never repeated. */
const ASKED = 'bharaghor.near.asked';
/** Long enough to see what the page is before the browser asks. */
const ASK_AFTER = 2500;

function remember(place: number | null) {
  try {
    if (place === null) localStorage.removeItem(REMEMBERED);
    else localStorage.setItem(REMEMBERED, String(place));
  } catch {
    // Blocked storage: the choice lasts until the page closes.
  }
}

/**
 * The hero's live line: how many places are vacant near the visitor at this moment. The browser
 * asks for the location once, on the first visit; after a yes the count follows the visitor as they
 * move. The position is matched to an area here and never sent anywhere.
 */
export function HeroNear({
  locale,
  t,
  places,
  table,
  initial,
}: {
  locale: Locale;
  t: LiveText;
  places: NamedPlace[];
  table: BlockTable;
  initial: Promise<VacantBlock[] | null>;
}) {
  const [spot, setSpot] = useState<Spot | null>(null);
  const [state, setState] = useState<'idle' | 'locating' | 'blocked' | 'notFound'>('idle');

  const watch = useRef<number | null>(null);

  const stop = () => {
    if (watch.current !== null) navigator.geolocation.clearWatch(watch.current);
    watch.current = null;
  };

  const pick = (index: number | null) => {
    const place = index === null ? undefined : places[index];
    stop();
    remember(place ? index : null);
    setSpot(place ? { at: place.at, name: place.name, picked: true } : null);
    setState('idle');
  };

  /** `quiet`: the page asked, not the visitor, so a no is simply left at that. */
  const locate = (quiet = false) => {
    if (!('geolocation' in navigator)) {
      if (!quiet) setState('notFound');
      return;
    }
    stop();
    if (!quiet) setState('locating');
    let found = false;
    watch.current = navigator.geolocation.watchPosition(
      ({ coords }) => {
        if (coords.accuracy > ROUGH_METRES) {
          if (!found && !quiet) setState('notFound');
          return;
        }
        found = true;
        const at: Point = [coords.longitude, coords.latitude];
        remember(null);
        setSpot({ at, name: neighbourhood(at, places), picked: false });
        setState('idle');
      },
      (error) => {
        // Losing the signal later keeps the last known area.
        if (found || quiet) return;
        setState(error.code === error.PERMISSION_DENIED ? 'blocked' : 'notFound');
      },
      { maximumAge: 60_000, timeout: 12_000 },
    );
  };

  useEffect(() => {
    let current = true;
    let timer = 0;
    const arrive = async () => {
      const status = await navigator.permissions
        ?.query({ name: 'geolocation' })
        .catch(() => undefined);
      if (!current) return;
      let saved: string | null = null;
      let asked = true;
      try {
        saved = localStorage.getItem(REMEMBERED);
        asked = localStorage.getItem(ASKED) !== null;
      } catch {
        // Blocked storage: nothing was remembered, and asking could repeat, so it waits for a tap.
      }
      if (saved !== null) pick(Number(saved));
      else if (status?.state === 'granted') locate(true);
      else if (status?.state === 'prompt' && !asked)
        timer = window.setTimeout(() => {
          localStorage.setItem(ASKED, '1');
          locate(true);
        }, ASK_AFTER);
    };
    void arrive();
    return () => {
      current = false;
      clearTimeout(timer);
      stop();
    };
    // Once per visit: `pick` and `locate` read only props, which do not change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const label = !spot
    ? t.allAreas
    : spot.picked
      ? spot.name
      : spot.name
        ? fill(t.near, { area: spot.name })
        : t.outside;

  return (
    <div className="near">
      <div className="near-where">
        <label className="near-pick">
          <MapPin aria-hidden="true" />
          <span aria-hidden="true">{label}</span>
          <ChevronDown aria-hidden="true" />
          <select
            aria-label={t.pick}
            value={spot?.picked ? places.findIndex((place) => place.name === spot.name) : ''}
            onChange={(event) =>
              pick(event.target.value === '' ? null : Number(event.target.value))
            }
          >
            <option value="">{t.allAreas}</option>
            {places.map((place, index) => (
              <option key={place.name} value={index}>
                {place.name}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="near-me"
          onClick={() => locate()}
          disabled={state === 'locating'}
          aria-describedby="nearPrivacy"
        >
          <LocateFixed aria-hidden="true" />
          {state === 'locating' ? t.locating : t.locate}
        </button>
        <span id="nearPrivacy" className="sr-only">
          {t.locatePrivacy}
        </span>
      </div>
      <Suspense fallback={<div className="near-count near-wait" aria-hidden="true" />}>
        <NearCount locale={locale} t={t} at={spot?.at ?? null} table={table} initial={initial} />
      </Suspense>
      {(state === 'blocked' || state === 'notFound') && (
        <p role="status" className="near-note">
          {t[state]}
        </p>
      )}
    </div>
  );
}

function NearCount({
  locale,
  t,
  at,
  table,
  initial,
}: {
  locale: Locale;
  t: LiveText;
  at: Point | null;
  table: BlockTable;
  initial: Promise<VacantBlock[] | null>;
}) {
  const { blocks, checkedAt } = useVacantBlocks(use(initial), table);
  // The API is out of reach: say nothing rather than show a wrong number.
  if (!blocks) return null;
  const around = vacantAround(at, blocks);
  if (around.kind === 'none') return <p className="near-count near-none">{t.noneNow}</p>;

  const count = formatNumber(around.count, locale);
  const label = around.kind === 'area' ? fill(t.vacantIn, { area: around.areaName }) : t.vacantAll;
  return (
    <Link
      href={`/${locale}/search${around.kind === 'area' ? `?area=${around.area}` : ''}`}
      className="near-count"
    >
      <span className="near-line">
        {/* A new number rises into place, so a change is noticed. */}
        <b key={count}>{count}</b>
        <span>{label}</span>
      </span>
      <span className="near-meta">
        <span className="near-live">
          <i aria-hidden="true" />
          {fill(t.live, { time: checkedAt ? formatDhakaTime(new Date(checkedAt), locale) : '' })}
        </span>
        {around.kind === 'area' && around.km >= 0.8 ? (
          <span>{fill(t.away, { km: formatKm(around.km, locale) })}</span>
        ) : (
          checkedAt && (
            <span>
              {fill(t.lastConfirmed, {
                ago: formatAgo(new Date(around.confirmedAt), new Date(checkedAt), locale),
              })}
            </span>
          )
        )}
      </span>
    </Link>
  );
}
