import Image from 'next/image';
import Link from 'next/link';
import { ViewTransition } from 'react';
import { Mars, Venus } from 'lucide-react';
import { blocks, costOf, type ListingCard as Listing } from '@renthome/contracts';
import { fill, formatAgo, formatNumber, formatShortDate, formatTaka } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import { cn } from '@renthome/ui/cn';
import { EvidenceChip } from '@renthome/ui/evidence-chip';
import { FreshChip } from '@renthome/ui/fresh-chip';
import type { Dictionary } from '@/i18n/dictionary';
import { featureIcon } from '../listing/feature-icons';

interface ListingCardProps {
  listing: Listing;
  locale: Locale;
  t: Dictionary['listing'];
  now: Date;
  /** The first cards are above the fold: load their photos eagerly for LCP. */
  priority: boolean;
}

export function ListingCard({ listing, locale, t, now, priority }: ListingCardProps) {
  const cost = costOf(listing);
  const taka = (value: number) => formatTaka(value, locale);
  const block = blocks[listing.block].name[locale];
  const title = fill(t.categoryIn, { category: t.category[listing.category], block });
  const confirmedAt = new Date(listing.confirmedAt);
  const fresh = now.getTime() - confirmedAt.getTime() < 24 * 3_600_000;

  const parts = [
    { text: fill(t.rent, { amount: taka(listing.rent) }), unknown: false },
    listing.serviceCharge === null
      ? null
      : {
          text:
            listing.serviceCharge === 0
              ? t.noService
              : fill(t.service, { amount: taka(listing.serviceCharge) }),
          unknown: false,
        },
    listing.utilitiesEstimate === null
      ? { text: t.utilitiesUnknown, unknown: true }
      : { text: fill(t.utilities, { amount: taka(listing.utilitiesEstimate) }), unknown: false },
  ].filter((part) => part !== null);

  const total = cost.monthlyIsPartial
    ? fill(t.from, { amount: taka(cost.monthly) })
    : taka(cost.monthly);
  const moveIn =
    cost.moveIn === null || listing.advanceMonths === null
      ? t.moveInUnknown
      : `${fill(t.moveIn, { amount: taka(cost.moveIn) })} · ${fill(t.moveInAdvance, { n: formatNumber(listing.advanceMonths, locale) })}`;

  const GenderIcon = listing.gender === 'female' ? Venus : Mars;

  return (
    <article
      data-block={listing.block}
      className="relative grid grid-cols-1 gap-3 rounded-lg border border-line bg-surface p-2 hover:border-line-strong data-[linked=true]:border-navy md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:gap-5 xl:grid-cols-[minmax(0,17.5rem)_minmax(0,1fr)]"
    >
      <div className="relative aspect-[4/3] self-start overflow-hidden rounded-md bg-subtle">
        <ViewTransition name={`photo-${listing.id}`} share="morph" default="none">
          <div className="absolute inset-0">
            <Image
              src={listing.photoUrl}
              alt={fill(t.photoAlt, { category: t.category[listing.category], block })}
              fill
              sizes="(min-width: 1280px) 280px, (min-width: 768px) 240px, calc(100vw - 48px)"
              priority={priority}
              className="object-cover"
            />
          </div>
        </ViewTransition>
        <FreshChip
          className="absolute top-2.5 left-2.5"
          pulse={fresh}
          label={fill(t.confirmed, { ago: formatAgo(confirmedAt, now, locale) })}
        />
      </div>

      <div className="flex min-w-0 flex-col px-2 pb-2 md:py-1.5 md:pr-3 md:pl-0">
        <h2 className="text-[15px] font-medium">
          <Link
            href={`/${locale}/listing/${listing.id}`}
            transitionTypes={['nav-forward']}
            prefetch
            className="after:absolute after:inset-0 after:rounded-lg"
          >
            {title}
          </Link>
        </h2>
        <p className="text-sm text-muted">
          {fill(t.commute, {
            min: formatNumber(listing.commute.minutes, locale),
            place: t.places[listing.commute.to],
          })}
        </p>

        <p className="mt-3 flex flex-wrap items-baseline gap-x-2">
          <span className="text-[2rem] leading-none font-normal tracking-[-0.02em] tabular-nums">
            {total}
          </span>
          <span className="text-[13px] text-muted">
            {cost.monthlyIsPartial ? t.perMonthOnly : t.perMonth}
          </span>
        </p>
        <p className="mt-2 text-[13px] text-muted tabular-nums">
          {parts.map((part, i) => (
            <span key={part.text}>
              {i > 0 && ' + '}
              <span
                className={cn(
                  'whitespace-nowrap',
                  part.unknown &&
                    'text-ink underline decoration-line-strong decoration-dotted underline-offset-4',
                )}
              >
                {part.text}
              </span>
            </span>
          ))}
        </p>
        <p className="mt-1 text-[13px] tabular-nums">{moveIn}</p>

        <ul className="mt-4 flex flex-wrap gap-1.5">
          {listing.checks.map((check) => (
            <li key={check.kind}>
              <EvidenceChip
                label={fill(t.checks[check.kind], {
                  date: formatShortDate(new Date(check.at), locale),
                })}
              />
            </li>
          ))}
        </ul>

        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
          {listing.gender !== 'any' && (
            <li className="inline-flex items-center gap-1.5 text-ink">
              <GenderIcon aria-hidden="true" className="size-4" strokeWidth={1.5} />
              {t.gender[listing.gender]}
            </li>
          )}
          {listing.features.map((feature) => {
            const Icon = featureIcon[feature];
            return (
              <li key={feature} className="inline-flex items-center gap-1.5">
                <Icon aria-hidden="true" className="size-4" strokeWidth={1.5} />
                {t.features[feature]}
              </li>
            );
          })}
        </ul>
      </div>
    </article>
  );
}
