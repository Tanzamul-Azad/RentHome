import { connection } from 'next/server';
import { fill, formatAgo, formatDay, formatNumber, formatShortDate } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import { EvidenceChip } from '@renthome/ui/evidence-chip';
import { FreshChip } from '@renthome/ui/fresh-chip';
import { Skeleton } from '@renthome/ui/skeleton';
import { SavedIntents } from '@/features/saved/intents';
import type { Dictionary } from '@/i18n/dictionary';
import { ListingCard } from '../search/listing-card';
import { findListing, nearbyListings } from './data';

/*
 * Everything here depends on the current time, so it renders per request inside <Suspense>,
 * while the rest of the listing page is prerendered.
 */

interface LiveProps {
  id: string;
  locale: Locale;
  t: Dictionary;
}

async function live(id: string) {
  await connection();
  const now = new Date();
  return { now, listing: findListing(id, now) };
}

function checkLabel(
  t: Dictionary,
  kind: keyof Dictionary['listing']['checks'],
  at: string,
  locale: Locale,
): string {
  return fill(t.listing.checks[kind], { date: formatShortDate(new Date(at), locale) });
}

/** Freshness, availability and the dated check chips under the title. */
export async function ListingStatus({ id, locale, t }: LiveProps) {
  const { now, listing } = await live(id);
  if (!listing) return null;
  const d = t.detail;
  const confirmedAt = new Date(listing.confirmedAt);
  const ago = formatAgo(confirmedAt, now, locale);
  const fresh = now.getTime() - confirmedAt.getTime() < 24 * 3_600_000;
  const availableNow = Date.parse(`${listing.availableFrom}T23:59:59+06:00`) <= now.getTime();

  return (
    <div className="mt-3">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-2 text-muted">
        <FreshChip pulse={fresh} label={fill(t.listing.confirmed, { ago })} />
        <span>
          {availableNow
            ? d.availability.now
            : fill(d.availability.from, { date: formatDay(listing.availableFrom, locale) })}
          {' · '}
          {listing.minStayMonths
            ? fill(d.availability.minStay, { n: formatNumber(listing.minStayMonths, locale) })
            : d.availability.noMinStay}
        </span>
      </p>
      <ul className="mt-4 flex flex-wrap gap-1.5">
        {listing.checks.map((check) => (
          <li key={check.kind}>
            <EvidenceChip label={checkLabel(t, check.kind, check.at, locale)} />
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ListingStatusSkeleton() {
  return (
    <div className="mt-3">
      <Skeleton className="h-7 w-72 max-w-full rounded-full" />
      <Skeleton className="mt-4 h-7 w-80 max-w-full rounded-full" />
    </div>
  );
}

/** Each check with its date and what it means. */
export async function ListingChecks({ id, locale, t }: LiveProps) {
  const { listing } = await live(id);
  if (!listing) return null;
  return (
    <ul className="flex flex-col gap-4">
      {listing.checks.map((check) => (
        <li
          key={check.kind}
          className="flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:gap-4"
        >
          <span className="shrink-0 sm:w-56">
            <EvidenceChip label={checkLabel(t, check.kind, check.at, locale)} />
          </span>
          <span className="text-[15px]">{t.detail.checks[check.kind]}</span>
        </li>
      ))}
    </ul>
  );
}

export function ListingChecksSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-7 w-full max-w-xl" />
      <Skeleton className="h-7 w-full max-w-lg" />
    </div>
  );
}

/** Other vacant places in the same area. */
export async function NearbyListings({ id, locale, t }: LiveProps) {
  const { now, listing } = await live(id);
  if (!listing) return null;
  const nearby = nearbyListings(listing, now);
  if (nearby.length === 0) return null;
  return (
    <section aria-labelledby="nearby-heading" className="mt-16 border-t border-line pt-10">
      <h2 id="nearby-heading" className="text-2xl font-normal tracking-[-0.02em]">
        {t.detail.more}
      </h2>
      <SavedIntents t={t.search.save} />
      <ul className="mt-6 grid gap-4 xl:grid-cols-2">
        {nearby.map((other) => (
          <li key={other.id}>
            <ListingCard
              listing={other}
              locale={locale}
              t={t.listing}
              results={t.search}
              now={now}
              priority={false}
              why={[]}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
