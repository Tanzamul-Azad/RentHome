import Link from 'next/link';
import type { ReactNode } from 'react';
import type { ListingDetail } from '@findspace/contracts';
import { fill, formatClock, formatNumber } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { cn } from '@findspace/ui/cn';
import { HomeIcon, type HomeIconName } from '@/components/home-icons';
import type { Dictionary } from '@/i18n/dictionary';
import { Commutes } from './commutes';

interface ListingFactsProps {
  listing: ListingDetail;
  locale: Locale;
  t: Dictionary;
  /** Streamed: the dates of our checks. */
  checks: ReactNode;
}

/**
 * Everything there is to know about a place on one sheet: its numbers, what it comes with, who it
 * suits and its rules, what we checked, and the way to work or campus.
 */
export function ListingFacts({ listing, locale, t, checks }: ListingFactsProps) {
  const d = t.detail;
  const n = (value: number) => formatNumber(value, locale);
  const facts: { icon: HomeIconName; label: string; value: string | null }[] = [
    {
      icon: 'floor',
      label: d.facts.floorLabel,
      value: fill(d.facts.floorOf, { floor: n(listing.floor), floors: n(listing.floors) }),
    },
    {
      icon: 'bathroom',
      label: d.facts.bathLabel,
      value:
        listing.bathroom &&
        (listing.bathroom === 'attached' ? d.facts.bathOwn : d.facts.bathTogether),
    },
    {
      icon: listing.gender === 'any' ? 'share' : listing.gender,
      label: d.facts.forLabel,
      value: listing.gender === 'any' ? d.facts.forAnyone : t.listing.gender[listing.gender],
    },
    {
      icon: listing.category === 'mess' ? 'mess' : 'seat',
      label: d.facts.shareLabel,
      value: listing.roomShare ? n(listing.roomShare) : null,
    },
    {
      icon: 'size',
      label: d.facts.sizeLabel,
      value: listing.sizeSqft ? fill(d.facts.sizeValue, { n: n(listing.sizeSqft) }) : null,
    },
    {
      icon: 'gate',
      label: d.facts.gateLabel,
      value: listing.gateClosesAt ? formatClock(listing.gateClosesAt, locale) : d.facts.gateNone,
    },
  ];

  return (
    <section
      id="listing-place"
      aria-labelledby="listing-facts"
      className="overflow-hidden rounded-lg border border-line-strong bg-surface"
    >
      <h2 id="listing-facts" className="sr-only">
        {d.facts.title}
      </h2>
      {/* The last row stretches, so an uneven number of facts leaves no empty box. */}
      <dl className="flex flex-wrap gap-px bg-line">
        {facts
          .filter(({ value }) => value !== null)
          .map(({ icon, label, value }) => (
            <div
              key={label}
              className="flex grow basis-33 flex-col bg-surface p-4 max-md:relative max-md:py-3.5 max-md:pr-1.5 max-md:pl-13 md:p-5"
            >
              <HomeIcon
                name={icon}
                className="size-7 text-navy max-md:absolute max-md:top-4 max-md:left-4"
              />
              <dt className="text-[13px] text-muted md:mt-3">{label}</dt>
              <dd className="mt-0.5 text-[17px] leading-snug tracking-[-0.01em] text-ink max-md:text-base max-md:leading-snug">
                {value}
              </dd>
            </div>
          ))}
      </dl>

      <div className="grid border-t border-line md:grid-cols-[1.25fr_1fr]">
        <Part title={d.included}>
          <Options
            className="grid-cols-2 xl:grid-cols-3"
            options={[
              ...listing.features.map((id) => ({ id, text: t.listing.features[id] })),
              ...listing.amenities.map((id) => ({ id, text: d.amenities[id] })),
            ]}
          />
        </Part>
        <div className="bg-tint-sky">
          {listing.suits.length > 0 && (
            <Part title={d.suits.title}>
              <Options
                className="grid-cols-2"
                options={listing.suits.map((id) => ({ id, text: d.suits[id] }))}
              />
            </Part>
          )}
          {listing.rules.length > 0 && (
            <Part title={d.rules.title} className={cn(listing.suits.length > 0 && 'pt-0!')}>
              <Options options={listing.rules.map((id) => ({ id, text: d.rules[id] }))} />
            </Part>
          )}
        </div>
      </div>

      <Part
        id="listing-checks"
        title={d.checks.title}
        className="border-t border-line"
        aside={
          <Link
            href={`/${locale}/safety`}
            className="inline-flex min-h-11 items-center text-sm text-navy underline underline-offset-4"
          >
            {d.checks.how}
          </Link>
        }
      >
        {checks}
      </Part>

      <Part title={d.commute.title} className="border-t border-line">
        <Commutes commutes={listing.commutes} locale={locale} t={t} />
      </Part>
    </section>
  );
}

function Part({
  id,
  title,
  aside,
  className,
  children,
}: {
  id?: string;
  title: string;
  aside?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn('p-4 md:p-6', className)}>
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-x-4">
        <h3
          id={id}
          tabIndex={id ? -1 : undefined}
          className="scroll-mt-20 text-[17px] font-medium tracking-[-0.01em] text-ink"
        >
          {title}
        </h3>
        {aside}
      </div>
      {children}
    </div>
  );
}

function Options({
  options,
  className,
}: {
  options: { id: HomeIconName; text: string }[];
  className?: string;
}) {
  return (
    <ul className={cn('grid gap-x-4 gap-y-3.5 text-[15px]', className)}>
      {options.map(({ id, text }) => (
        <li key={id} className="flex items-center gap-3">
          <HomeIcon name={id} className="size-6 text-navy" />
          {text}
        </li>
      ))}
    </ul>
  );
}
