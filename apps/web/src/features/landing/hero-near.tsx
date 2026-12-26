'use client';

import Link from 'next/link';
import { Suspense, use, useEffect, useRef, useState } from 'react';
import { LocateFixed } from 'lucide-react';
import { fill, formatAgo, formatKm, formatNumber } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import type { LandingDictionary } from '@/i18n/dictionary';
import { vacantAround, vacantIn, type BlockTable, type Point, type VacantBlock } from './near';
import { useVacantBlocks } from './use-vacant-blocks';

type LiveText = LandingDictionary['landing']['hero']['live'];

/** Where to count: the area chosen in the search, or around the visitor's device. */
type Spot = { area: string } | { at: Point; tapped: boolean };

/** A position vaguer than this could be anywhere in the city, so it is not used. */
const ROUGH_METRES = 4000;
/** Set once the browser has asked on arrival, so a dismissed question is never repeated. */
const ASKED = 'findspace.near.asked';
/** Long enough to see what the page is before the browser asks. */
const ASK_AFTER = 2500;

const areaField = () => document.querySelector<HTMLSelectElement>('#hero-area');

interface HeroNearProps {
  locale: Locale;
  t: LiveText;
  table: BlockTable;
  initial: Promise<VacantBlock[] | null>;
}

/**
 * The hero's live line: how many places are vacant at this moment, in the area chosen in the
 * search below it or near the visitor. The browser asks for the location once, on the first visit;
 * after a yes the count follows the visitor as they move. The position is matched to an area here
 * and never sent anywhere.
 */
export function HeroNear({ locale, t, table, initial }: HeroNearProps) {
  const [spot, setSpot] = useState<Spot | null>(null);
  const [state, setState] = useState<'idle' | 'locating' | 'blocked' | 'notFound'>('idle');
  const watch = useRef<number | null>(null);

  const stop = () => {
    if (watch.current !== null) navigator.geolocation.clearWatch(watch.current);
    watch.current = null;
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
        setSpot({ at: [coords.longitude, coords.latitude], tapped: !quiet });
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
    const follow = (area: string | undefined) => {
      clearTimeout(timer);
      stop();
      setSpot(area ? { area } : null);
      setState('idle');
    };
    // The search is streamed in on its own, so its field is listened to from the page
    const onChange = ({ target }: Event) => {
      if (target instanceof HTMLSelectElement && target === areaField()) follow(target.value);
    };
    document.addEventListener('change', onChange);

    const arrive = async () => {
      const chosen = areaField()?.value;
      if (chosen) return follow(chosen);
      const status = await navigator.permissions
        ?.query({ name: 'geolocation' })
        .catch(() => undefined);
      if (!current || areaField()?.value) return;
      let asked = true;
      try {
        asked = localStorage.getItem(ASKED) !== null;
      } catch {
        // Blocked storage: asking could repeat on every visit, so it waits for a tap.
      }
      if (status?.state === 'granted') locate(true);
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
      document.removeEventListener('change', onChange);
      stop();
    };
    // Once per visit: `locate` reads nothing that changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="near">
      <Suspense fallback={<div className="near-count" aria-hidden="true" />}>
        <NearCount locale={locale} t={t} spot={spot} table={table} initial={initial} />
      </Suspense>
      <button
        type="button"
        className="near-me"
        onClick={() => locate()}
        disabled={state === 'locating'}
        aria-describedby="nearPrivacy"
      >
        <LocateFixed aria-hidden="true" />
        <span>{state === 'locating' ? t.locating : t.locate}</span>
      </button>
      <span id="nearPrivacy" className="sr-only">
        {t.locatePrivacy}
      </span>
      {(state === 'blocked' || state === 'notFound') && (
        <p role="status" className="near-note">
          {t[state]}
        </p>
      )}
    </div>
  );
}

/** The number to show for a spot, and where a tap on it goes. */
function count(spot: Spot | null, blocks: VacantBlock[], table: BlockTable) {
  if (spot && 'area' in spot) {
    const { area } = spot;
    const areaName = Object.values(table).find((block) => block.area === area)?.areaName ?? '';
    return { count: 0, confirmedAt: null, km: 0, area, areaName, ...vacantIn(area, blocks) };
  }
  const around = vacantAround(spot?.at ?? null, blocks);
  if (around.kind === 'none') return null;
  return around.kind === 'area' ? around : { ...around, km: 0, area: null, areaName: '' };
}

function NearCount({ locale, t, spot, table, initial }: HeroNearProps & { spot: Spot | null }) {
  const { blocks, checkedAt } = useVacantBlocks(use(initial), table);
  const here = blocks && count(spot, blocks, table);

  // "Near me" also sets the search, so the number and the search speak of the same area
  const found = spot && 'tapped' in spot && spot.tapped ? here?.area : null;
  useEffect(() => {
    const field = areaField();
    if (field && found) field.value = found;
  }, [found]);

  // The API is out of reach: say nothing rather than show a wrong number.
  if (!blocks) return null;
  if (!here) return <p className="near-count near-none">{t.noneNow}</p>;

  const shown = formatNumber(here.count, locale);
  return (
    <Link href={`/${locale}/search${here.area ? `?area=${here.area}` : ''}`} className="near-count">
      {/* A new number rises into place, so a change is noticed. */}
      <b key={shown}>{shown}</b>
      <span className="near-label">
        {here.area ? fill(t.vacantIn, { area: here.areaName }) : t.vacantAll}
      </span>
      <span className="near-meta">
        <i aria-hidden="true" />
        {here.km >= 0.8
          ? fill(t.away, { km: formatKm(here.km, locale) })
          : checkedAt && here.confirmedAt
            ? fill(t.lastConfirmed, {
                ago: formatAgo(new Date(here.confirmedAt), new Date(checkedAt), locale),
              })
            : t.live}
      </span>
    </Link>
  );
}
