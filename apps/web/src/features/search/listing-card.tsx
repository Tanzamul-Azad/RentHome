import { samplePhoto } from '@/features/listing/sample-photo';
import { formatTotal } from '../listing/format-total';
import { ListingPhoto } from '../listing/listing-photo';
import Link from 'next/link';
import { ViewTransition } from 'react';
import { Check, CircleCheck, Mars, Venus } from 'lucide-react';
import { blocks, costOf, type ListingCard as Listing } from '@renthome/contracts';
import { fill, formatAgo, formatNumber, formatShortDate, formatTaka } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import { cn } from '@renthome/ui/cn';
import { FreshChip } from '@renthome/ui/fresh-chip';
import { SaveButton } from '@/features/saved/save-button';
import type { Dictionary } from '@/i18n/dictionary';
import { featureIcon } from '../listing/feature-icons';

interface ListingCardProps {
  source?: string;
  listing: Listing;
  locale: Locale;
  t: Dictionary['listing'];
  /** The heart and the "why it matches" line. */
  results: Pick<Dictionary['search'], 'save' | 'why'>;
  now: Date;
  /** The first card is above the fold: load its photo first, for LCP. */
  priority: boolean;
  /** Why this place matches the filters; empty when there is nothing to say. */
  why: readonly string[];
}

export function ListingCard({
  listing,
  locale,
  t,
  results,
  now,
  priority,
  why,
  source = '',
}: ListingCardProps) {
  const cost = costOf(listing);
  const taka = (value: number) => formatTaka(value, locale);
  const block = blocks[listing.block].name[locale];
  const title = fill(t.categoryIn, { category: t.category[listing.category], block });
  const confirmedAt = new Date(listing.confirmedAt);
  const fresh = now.getTime() - confirmedAt.getTime() < 24 * 3_600_000;

  const parts = [
    { text: fill(t.rent, { amount: taka(listing.rent) }), unknown: false },
    listing.serviceCharge === null
      ? { text: t.serviceUnknown, unknown: true }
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
  ];

  const total = formatTotal(cost.monthly, cost.monthlyIsPartial, locale, t.from);
  const moveIn =
    cost.moveIn === null || listing.advanceMonths === null
      ? t.moveInUnknown
      : `${fill(t.moveIn, { amount: formatTotal(cost.moveIn, cost.monthlyIsPartial, locale, t.from) })} · ${
          listing.advanceMonths === 1
            ? t.moveInAdvanceOne
            : fill(t.moveInAdvance, { n: formatNumber(listing.advanceMonths, locale) })
        }`;

  const GenderIcon = listing.gender === 'female' ? Venus : Mars;

  return (
    <article
      data-block={listing.block}
      className="rental-row relative grid grid-cols-1 gap-3 border-b border-line-strong pb-6 md:grid-cols-[40%_minmax(0,1fr)] md:gap-6"
    >
      <div className="relative aspect-[16/10] overflow-hidden rounded-md bg-subtle md:aspect-auto md:min-h-64">
        <ViewTransition name={`photo-${listing.id}`} share="morph" default="none">
          <div className="absolute inset-0">
            <ListingPhoto
              src={samplePhoto(listing.photoUrl)}
              alt={fill(t.photoAlt, { category: t.category[listing.category], block })}
              unavailable={t.photoUnavailable}
              sizes="(min-width: 1440px) 340px, (min-width: 1024px) 24vw, (min-width: 768px) 40vw, calc(100vw - 32px)"
              priority={priority}
              quality={60}
              className="object-cover"
            />
          </div>
        </ViewTransition>
        <FreshChip
          className="absolute top-2.5 left-2.5"
          pulse={fresh}
          label={fill(t.confirmed, { ago: formatAgo(confirmedAt, now, locale) })}
        />
        <SaveButton
          id={listing.id}
          place={title}
          t={results.save}
          className="absolute top-2 right-2"
        />
      </div>

      <div className="flex min-w-0 flex-col md:py-1.5">
        <h2 className="text-xl leading-snug font-medium tracking-[-0.025em] md:text-[1.375rem]">
          <Link
            href={`/${locale}/listing/${listing.id}${source}`}
            transitionTypes={['nav-forward']}
            prefetch
            className="after:absolute after:inset-0 after:rounded-md"
          >
            {title}
          </Link>
        </h2>
        <p className="mt-1 text-sm text-muted">
          {fill(t.commute, {
            min: formatNumber(listing.commute.minutes, locale),
            place: t.places[listing.commute.to],
          })}
        </p>

        <p className="mt-4 flex flex-wrap items-baseline gap-x-2">
          <span className="text-[1.7rem] leading-tight font-medium tracking-[-0.025em] text-navy tabular-nums">
            {total}
          </span>
          <span className="text-[13px] text-muted">
            {cost.monthlyIsPartial ? t.perMonthOnly : t.perMonth}
          </span>
        </p>
        <p className="mt-1 text-sm text-muted tabular-nums">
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
        <p className="mt-1 text-sm tabular-nums">{moveIn}</p>
        {why.length > 0 && (
          <p className="mt-3 flex items-start gap-1.5 text-[13px] font-medium text-navy max-md:mt-2.5">
            <CircleCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
            <span>
              <span className="sr-only">{results.why.label}: </span>
              {why.join(', ')}
            </span>
          </p>
        )}

        <ul className="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-navy">
          {listing.checks.map((check) => (
            <li key={check.kind} className="inline-flex items-center gap-1">
              <Check aria-hidden="true" className="size-3.5 shrink-0 text-fresh-ink" />
              {fill(t.checks[check.kind], {
                date: formatShortDate(new Date(check.at), locale),
              })}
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
