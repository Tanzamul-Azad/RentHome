import { samplePhoto } from '@/features/listing/sample-photo';
import { formatTotal } from '../listing/format-total';
import { ListingPhoto } from '../listing/listing-photo';
import Link from 'next/link';
import { ViewTransition, type ReactNode } from 'react';
import { Check, CircleCheck, Images, Mars, Venus } from 'lucide-react';
import { costOf, placeName, type ListingCard as Listing } from '@renthome/contracts';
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
  /** A full-width card. Set by its position in the list only, so it never means "recommended". */
  wide?: boolean;
  /** A control of the page the card is on (Compare), under everything else. */
  action?: ReactNode;
}

/**
 * The photo is the card: the total, the kind of place and its block sit on it, over a scrim that
 * grows with the text. What makes up the total and who checked the place follow underneath.
 */
export function ListingCard({
  listing,
  locale,
  t,
  results,
  now,
  priority,
  why,
  source = '',
  wide = false,
  action,
}: ListingCardProps) {
  const cost = costOf(listing);
  const taka = (value: number) => formatTaka(value, locale);
  const block = placeName(listing.block, locale);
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
      className="rental-row relative flex h-full flex-col overflow-hidden rounded-lg border border-line-strong bg-surface"
    >
      {/* Photo and text share one grid cell. The scrim is not positioned, so the title link can
          stretch over the whole card. */}
      <div
        className={cn(
          'isolate grid bg-midnight',
          wide ? 'aspect-[4/5] sm:aspect-[16/10] lg:aspect-[16/9]' : 'aspect-[4/3]',
        )}
      >
        <ViewTransition name={`photo-${listing.id}`} share="morph" default="none">
          <div className="relative overflow-hidden [grid-area:1/1]">
            <ListingPhoto
              src={samplePhoto(listing.photoUrl)}
              alt={fill(t.photoAlt, { category: t.category[listing.category], block })}
              unavailable={t.photoUnavailable}
              sizes={
                wide
                  ? '(min-width: 1440px) 850px, (min-width: 1024px) 58vw, 100vw'
                  : '(min-width: 1440px) 416px, (min-width: 1024px) 28vw, (min-width: 768px) 48vw, 100vw'
              }
              priority={priority}
              quality={60}
            />
          </div>
        </ViewTransition>
        <div
          className={cn(
            'z-1 self-end bg-linear-to-t from-midnight/88 via-midnight/75 to-transparent px-4 pt-14 pb-3.5 text-on-midnight [grid-area:1/1] md:px-5',
            wide && 'md:pt-20 md:pb-5',
          )}
        >
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span
              className={cn(
                'text-[2rem] leading-tight font-normal tracking-[-0.03em] tabular-nums',
                wide && 'md:text-[2.75rem]',
              )}
            >
              {formatTotal(cost.monthly, cost.monthlyIsPartial, locale, t.from)}
            </span>
            <span className="text-sm">{cost.monthlyIsPartial ? t.perMonthOnly : t.perMonth}</span>
          </p>
          <div className="mt-0.5 flex items-end justify-between gap-3">
            <h2
              className={cn(
                'text-[1.0625rem] leading-snug font-medium tracking-[-0.01em]',
                wide && 'md:text-[1.375rem]',
              )}
            >
              <Link
                href={`/${locale}/listing/${listing.id}${source}`}
                transitionTypes={['nav-forward']}
                prefetch
                className="after:absolute after:inset-0 after:rounded-lg"
              >
                {title}
              </Link>
            </h2>
            {listing.photoCount > 1 && (
              <span className="inline-flex shrink-0 items-center gap-1.5 text-sm tabular-nums">
                <Images aria-hidden="true" className="size-4" strokeWidth={1.5} />
                <span aria-hidden="true">{formatNumber(listing.photoCount, locale)}</span>
                <span className="sr-only">
                  {fill(t.photoCount, { n: formatNumber(listing.photoCount, locale) })}
                </span>
              </span>
            )}
          </div>
        </div>
      </div>
      <FreshChip
        className="absolute top-3 left-3 z-2"
        pulse={fresh}
        label={fill(t.confirmed, { ago: formatAgo(confirmedAt, now, locale) })}
      />
      <SaveButton
        id={listing.id}
        place={title}
        t={results.save}
        className="absolute top-2 right-2"
      />

      <div className="flex flex-1 flex-col gap-3 p-4 text-sm md:px-5">
        {why.length > 0 && (
          <p className="flex items-start gap-1.5 font-medium text-navy">
            <CircleCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
            <span>
              <span className="sr-only">{results.why.label}: </span>
              {why.join(', ')}
            </span>
          </p>
        )}
        <div className={cn('grid gap-3', wide && 'md:grid-cols-2 md:gap-8')}>
          <div className="tabular-nums">
            <p className="text-muted">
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
            <p className="mt-1">{moveIn}</p>
          </div>
          <ul className="flex flex-wrap content-start gap-x-4 gap-y-1 text-muted">
            <li>
              {fill(t.commute, {
                min: formatNumber(listing.commute.minutes, locale),
                place: t.places[listing.commute.to],
              })}
            </li>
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
        {listing.checks.length > 0 && (
          <ul className="mt-auto flex flex-wrap gap-x-4 gap-y-1 border-t border-line pt-3 text-[13px] text-navy">
            {listing.checks.map((check) => (
              <li key={check.kind} className="inline-flex items-center gap-1">
                <Check aria-hidden="true" className="size-3.5 shrink-0 text-fresh-ink" />
                {fill(t.checks[check.kind], {
                  date: formatShortDate(new Date(check.at), locale),
                })}
              </li>
            ))}
          </ul>
        )}
        {/* Above the title link, which covers the whole card. */}
        {action && <div className="relative z-1">{action}</div>}
      </div>
    </article>
  );
}
