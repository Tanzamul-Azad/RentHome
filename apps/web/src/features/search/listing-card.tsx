import Link from 'next/link';
import { ViewTransition, type ReactNode } from 'react';
import { Check, CircleCheck, MessageCircle } from 'lucide-react';
import {
  costOf,
  placeName,
  type CheckKind,
  type ListingCard as Listing,
} from '@findspace/contracts';
import { fill, formatAgo, formatNumber, formatShortDate } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { FreshChip } from '@findspace/ui/fresh-chip';
import { HomeIcon } from '@/components/home-icons';
import { SaveButton } from '@/features/saved/save-button';
import type { Dictionary } from '@/i18n/dictionary';
import { formatTotal } from '../listing/format-total';
import { ListingPhoto } from '../listing/listing-photo';
import { samplePhoto } from '../listing/sample-photo';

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
  /** A control of the page the card is on (Compare), under everything else. */
  action?: ReactNode;
}

/** How many features show as icons; the rest are counted. The place's page names them all. */
const ICONS = 3;

/** The check that says most is the one the card names. */
const strongest: CheckKind[] = ['site_visit', 'photos_on_site', 'owner_permission', 'phone'];

/**
 * Mostly photo, and one size for every place, so a page of them compares at a glance. Under the
 * photo only what decides a click: the total, what and where, the way to work or campus, what it
 * has, and the strongest check. The rest is on the place's page.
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
  action,
}: ListingCardProps) {
  const cost = costOf(listing);
  const block = placeName(listing.block, locale);
  const category = t.category[listing.category];
  const title = fill(t.categoryIn, { category, block });
  const confirmedAt = new Date(listing.confirmedAt);
  const fresh = now.getTime() - confirmedAt.getTime() < 24 * 3_600_000;
  const hidden = listing.features.length - ICONS;
  const check = strongest.flatMap((kind) => listing.checks.find((c) => c.kind === kind) ?? [])[0];

  return (
    <article
      data-block={listing.block}
      className="rental-row relative isolate flex h-full flex-col overflow-hidden rounded-lg border border-line-strong bg-linear-to-b from-tint-sky from-60% to-surface"
    >
      <ViewTransition name={`photo-${listing.id}`} share="morph" default="none">
        {/* Behind the words, so the title link can stretch over the whole card. Lower on a phone,
            where cards stand one above another and two should fit the screen. */}
        <div className="photo-melt relative -z-1 aspect-square overflow-hidden max-md:aspect-4/3">
          <ListingPhoto
            src={samplePhoto(listing.photoUrl)}
            alt={fill(t.photoAlt, { category, block })}
            unavailable={t.photoUnavailable}
            sizes="(min-width: 1024px) 420px, (min-width: 768px) 48vw, 100vw"
            priority={priority}
            quality={60}
          />
        </div>
      </ViewTransition>
      <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5">
        <FreshChip
          pulse={fresh}
          label={fill(t.confirmed, { ago: formatAgo(confirmedAt, now, locale) })}
        />
        {listing.gender !== 'any' && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface/90 py-1 pr-3 pl-2 text-[13px] font-medium backdrop-blur-sm">
            <HomeIcon name={listing.gender} className="size-4 text-navy" />
            {t.gender[listing.gender]}
          </span>
        )}
      </div>
      <SaveButton
        id={listing.id}
        place={title}
        t={results.save}
        className="absolute top-2 right-2"
      />
      <Link
        href={`/${locale}/listing/${listing.id}${source}#listing-ask`}
        prefetch={false}
        aria-label={fill(t.message, { place: title })}
        title={t.messageShort}
        className="absolute top-15 right-2 z-10 grid size-11 place-items-center rounded-full bg-navy text-canvas shadow-sm shadow-ink/20 hover:bg-ink"
      >
        <MessageCircle aria-hidden="true" className="size-5" strokeWidth={1.75} />
      </Link>

      <div className="-mt-12 flex flex-1 flex-col px-4 pb-3.5">
        <p className="flex items-end gap-2 tabular-nums">
          <span className="text-[1.75rem] leading-none tracking-[-0.035em] whitespace-nowrap">
            {formatTotal(cost.monthly, cost.monthlyIsPartial, locale, t.from)}
          </span>
          <span className="text-xs leading-tight text-muted">
            {cost.monthlyIsPartial ? t.perMonthPartial : t.perMonth}
          </span>
        </p>
        <h2 className="mt-1.5 text-[1.0625rem] leading-snug font-medium tracking-[-0.01em]">
          <Link
            href={`/${locale}/listing/${listing.id}${source}`}
            transitionTypes={['nav-forward']}
            prefetch
            className="after:absolute after:inset-0 after:rounded-lg"
          >
            {title}
          </Link>
        </h2>
        {listing.availableFrom && (
          <p className="mt-1 text-sm font-medium text-fresh-ink">
            {listing.availableFrom <= new Date(now.getTime() + 21600000).toISOString().slice(0, 10)
              ? t.today
              : fill(t.starts, { date: formatShortDate(new Date(listing.availableFrom), locale) })}
          </p>
        )}
        <p className="mt-1 flex flex-wrap items-center gap-1 text-[13px] text-muted">
          <HomeIcon name="bus" className="text-navy" />
          {listing.commute.source && t[listing.commute.source]}{' '}
          {listing.commute.mode && t.modes[listing.commute.mode]}{' '}
          {fill(t.commute, {
            min: formatNumber(listing.commute.minutes, locale),
            place: t.places[listing.commute.to],
          })}
        </p>
        {why.length > 0 && (
          <p className="mt-1.5 flex items-start gap-2 text-[13px] font-medium text-navy">
            <CircleCheck
              aria-hidden="true"
              className="mx-0.5 mt-px size-4 shrink-0"
              strokeWidth={1.75}
            />
            <span>
              <span className="sr-only">{results.why.label}: </span>
              {why.join(', ')}
            </span>
          </p>
        )}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-3 text-xs">
          {listing.features.length > 0 && (
            <ul className="flex items-center gap-2.5 text-navy">
              {listing.features.map((feature, i) => (
                <li
                  key={feature}
                  title={t.features[feature]}
                  className={i < ICONS ? 'relative z-1' : 'sr-only'}
                >
                  <HomeIcon name={feature} />
                  <span className="sr-only">{t.features[feature]}</span>
                </li>
              ))}
              {hidden > 0 && (
                <li aria-hidden="true" className="text-muted tabular-nums">
                  +{formatNumber(hidden, locale)}
                </li>
              )}
            </ul>
          )}
          {check && (
            <p className="flex items-center gap-1 text-fresh-ink">
              <Check aria-hidden="true" className="size-3.5 shrink-0" />
              {fill(t.checks[check.kind], { date: formatShortDate(new Date(check.at), locale) })}
            </p>
          )}
        </div>
        {/* Above the title link, which covers the whole card. */}
        {action && <div className="relative z-1 mt-3">{action}</div>}
      </div>
    </article>
  );
}
