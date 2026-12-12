import { ListingPhoto } from '../listing/listing-photo';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { commutePlaces } from '@renthome/contracts';
import { fill, formatDay, formatNumber, formatShortDate, formatTaka } from '@renthome/i18n/format';
import { cn } from '@renthome/ui/cn';
import type { SavedPlace } from './saved-content';
import type { SavedProps } from './saved-workspace';

interface CompareProps extends SavedProps {
  places: SavedPlace[];
  back: string;
  listingHref: (id: string) => string;
  now: Date;
}

export function ComparePlaces({ locale, text, places, back, listingHref, now }: CompareProps) {
  const { saved: s, cost, listing: l, commute, availability } = text;
  const amount = (value: number | null) =>
    value === null ? cost.unknown : formatTaka(value, locale);
  const destinations = commutePlaces.filter((to) =>
    places.some(({ listing }) => listing.commutes.some((trip) => trip.to === to)),
  );
  const rows: { label: string; value: (p: SavedPlace) => ReactNode; highlight?: boolean }[] = [
    { label: cost.monthly, value: (p) => p.monthly, highlight: true },
    { label: cost.moveIn, value: (p) => p.moveIn, highlight: true },
    { label: s.confirmation, value: (p) => p.confirmed },
    {
      label: s.timing,
      value: ({ listing }) =>
        Date.parse(`${listing.availableFrom}T00:00:00+06:00`) <= now.getTime()
          ? availability.now
          : fill(availability.from, { date: formatDay(listing.availableFrom, locale) }),
    },
    ...destinations.map((to) => ({
      label: l.places[to],
      value: ({ listing }: SavedPlace) => {
        const trip = listing.commutes.find((item) => item.to === to);
        return trip
          ? fill(s.route, { min: formatNumber(trip.minutes, locale), mode: commute[trip.mode] })
          : s.noRoute;
      },
    })),
    { label: cost.rent, value: (p) => amount(p.listing.rent) },
    { label: cost.service, value: (p) => amount(p.listing.serviceCharge) },
    { label: cost.utilities, value: (p) => amount(p.listing.utilitiesEstimate) },
    {
      label: text.advance,
      value: ({ listing }) =>
        listing.advanceMonths === null ? cost.unknown : formatNumber(listing.advanceMonths, locale),
    },
    {
      label: text.audience,
      value: ({ listing }) => (listing.gender === 'any' ? text.any : l.gender[listing.gender]),
    },
    {
      label: text.facts.title,
      value: ({ listing }) => (
        <>
          <span className="block">
            {fill(text.facts.floor, {
              floor: formatNumber(listing.floor, locale),
              floors: formatNumber(listing.floors, locale),
            })}
          </span>
          {listing.bathroom === 'attached' ? text.facts.bathAttached : text.facts.bathShared}
          {listing.roomShare && (
            <span className="block">
              {fill(text.facts.share, { n: formatNumber(listing.roomShare, locale) })}
            </span>
          )}
        </>
      ),
    },
    {
      label: text.included,
      value: (p) =>
        p.listing.features.map((feature) => l.features[feature]).join(', ') || cost.unknown,
    },
    {
      label: text.checks,
      value: ({ listing }) =>
        listing.checks.length
          ? listing.checks.map((check) => (
              <span className="block py-1 text-[13px]" key={check.kind}>
                {fill(l.checks[check.kind], { date: formatShortDate(new Date(check.at), locale) })}
              </span>
            ))
          : cost.unknown,
    },
  ];
  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href={back}
        className="inline-flex min-h-11 items-center gap-2 text-sm text-navy hover:underline"
        transitionTypes={['nav-back']}
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {s.change}
      </Link>
      <h1
        id="comparison-title"
        className="mt-3 text-[2rem] leading-tight tracking-tight md:text-5xl"
      >
        {s.compareTitle}
      </h1>
      {places.length !== 2 ? (
        <p className="mt-5 rounded-lg bg-tint-warm p-5">{s.missing}</p>
      ) : (
        <>
          <p className="mt-3 text-sm text-muted">{text.sample}</p>
          {places.some((place) => place.cost.monthlyIsPartial) && (
            <p className="mt-3 rounded-sm bg-warn-bg px-4 py-3 text-sm text-warn-ink">
              {s.partial}
            </p>
          )}
          <div className="mt-6 grid grid-cols-2 gap-2 md:gap-4">
            {places.map(({ listing }) => (
              <div
                key={listing.id}
                className="relative aspect-[4/3] overflow-hidden rounded-md bg-subtle md:aspect-[2/1]"
              >
                <ListingPhoto
                  unavailable={l.photoUnavailable}
                  src={listing.photoUrl}
                  alt=""
                  sizes="(min-width: 816px) 376px, 48vw"
                  quality={60}
                />
              </div>
            ))}
          </div>
          <table
            aria-labelledby="comparison-title"
            className="w-full table-fixed border-separate border-spacing-0 text-center text-[15px]"
          >
            <thead className="sticky top-14 z-10 bg-canvas md:top-16">
              <tr>
                {places.map(({ listing, title }) => (
                  <th key={listing.id} scope="col" className="px-1 py-2 font-medium">
                    <Link
                      className="inline-flex min-h-11 items-center gap-1 text-navy hover:underline md:text-xl"
                      href={listingHref(listing.id)}
                    >
                      {title}
                      <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            {rows.map(({ label, value, highlight }, index) => (
              <tbody key={label} className={highlight ? 'bg-tint-sky' : 'bg-surface'}>
                <tr>
                  <th
                    id={`row-${index}`}
                    scope="rowgroup"
                    colSpan={2}
                    className="border-t border-line-strong pt-4 text-[13px] font-normal text-navy"
                  >
                    {label}
                  </th>
                </tr>
                <tr>
                  {places.map((place) => (
                    <td
                      key={place.listing.id}
                      className={cn(
                        'px-2 pt-1 pb-4 align-top tabular-nums first:border-r first:border-line-strong md:px-5 md:text-lg',
                        highlight && 'text-xl tracking-tight md:text-[2rem]',
                        label === s.confirmation && 'text-fresh-ink',
                      )}
                    >
                      {value(place)}
                    </td>
                  ))}
                </tr>
              </tbody>
            ))}
          </table>
          <p className="mt-3 text-sm text-muted">{commute.note}</p>
        </>
      )}
    </div>
  );
}
