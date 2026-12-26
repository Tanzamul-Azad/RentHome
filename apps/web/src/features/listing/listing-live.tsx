import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { checkKinds, type ListingCard as Card } from '@findspace/contracts';
import { fill, formatAgo, formatDay, formatNumber, formatShortDate } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { cn } from '@findspace/ui/cn';
import { FreshChip } from '@findspace/ui/fresh-chip';
import { Skeleton } from '@findspace/ui/skeleton';
import { HomeIcon } from '@/components/home-icons';
import type { Dictionary } from '@/i18n/dictionary';
import { ListingCard } from '../search/listing-card';
import { findListing, freshestListings, nearbyListings } from './data';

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
  const listing = await findListing(id);
  return { now: new Date(), listing };
}

/** Freshness and when someone can move in: the first thing under the photos. */
export async function ListingStatus({ id, locale, t }: LiveProps) {
  const { now, listing } = await live(id);
  // Rented or taken down since the page around this was kept: say so, instead of a price alone.
  if (!listing) notFound();
  const d = t.detail;
  const confirmedAt = new Date(listing.confirmedAt);
  const ago = formatAgo(confirmedAt, now, locale);
  const fresh = now.getTime() - confirmedAt.getTime() < 24 * 3_600_000;
  const availableNow = Date.parse(`${listing.availableFrom}T00:00:00+06:00`) <= now.getTime();

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <p className="text-xl tracking-[-0.02em] text-ink max-lg:text-balance md:text-2xl">
        {availableNow
          ? d.availability.now
          : fill(d.availability.from, { date: formatDay(listing.availableFrom, locale) })}
        <span className="text-muted">
          {' · '}
          {listing.minStayMonths
            ? fill(d.availability.minStay, { n: formatNumber(listing.minStayMonths, locale) })
            : d.availability.noMinStay}
        </span>
      </p>
      <FreshChip pulse={fresh} label={fill(t.listing.confirmed, { ago })} />
    </div>
  );
}

export function ListingStatusSkeleton() {
  return <Skeleton className="h-8 w-96 max-w-full" />;
}

/** All four checks: the date of each one we did, and plainly the ones we have not done. */
export async function ListingChecks({ id, locale, t }: LiveProps) {
  const { listing } = await live(id);
  if (!listing) return null;
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {checkKinds.map((kind) => {
        const done = listing.checks.find((check) => check.kind === kind);
        return (
          <li
            key={kind}
            className={cn(
              'flex gap-3 rounded-md p-3.5',
              done ? 'bg-tint-mint' : 'border border-dashed border-line-strong',
            )}
          >
            <HomeIcon name={kind} className={cn('size-7', done ? 'text-navy' : 'text-muted')} />
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap justify-between gap-x-3 text-[15px] font-medium text-ink">
                {t.safetyPage.names[kind]}
                <span className={cn('font-normal', done ? 'text-fresh-ink' : 'text-muted')}>
                  {done ? formatShortDate(new Date(done.at), locale) : t.detail.checks.notYet}
                </span>
              </p>
              {done && <p className="mt-0.5 text-sm text-ink/75">{t.detail.checks[kind]}</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function ListingChecksSkeleton() {
  return <Skeleton className="h-28 w-full" />;
}

/** Other vacant places in the same area. */
export async function NearbyListings({ id, locale, t }: LiveProps) {
  const { now, listing } = await live(id);
  if (!listing) return null;
  const nearby = await nearbyListings(listing);
  return <Row title={t.detail.more} places={nearby} now={now} locale={locale} t={t} />;
}

/** The three places confirmed most recently, for a link to a place that is gone. */
export async function FreshListings({ locale, t }: Omit<LiveProps, 'id'>) {
  await connection();
  const places = await freshestListings();
  return (
    <Row title={t.detail.notFound.fresh} places={places} now={new Date()} locale={locale} t={t} />
  );
}

function Row({
  title,
  places,
  now,
  locale,
  t,
}: Omit<LiveProps, 'id'> & { title: string; places: Card[]; now: Date }) {
  if (places.length === 0) return null;
  return (
    <section aria-labelledby="nearby-heading" className="mt-16 border-t border-line pt-10">
      <h2 id="nearby-heading" className="text-2xl font-normal tracking-[-0.02em]">
        {title}
      </h2>
      <ul className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {places.map((other) => (
          <li key={other.id} className="md:max-lg:last:odd:hidden">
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
