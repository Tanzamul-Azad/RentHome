import { samplePhoto } from '@/features/listing/sample-photo';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Flag, ImageOff } from 'lucide-react';
import { blocks, placeName, type ListingDetail as Listing } from '@findspace/contracts';
import { fill, formatNumber } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { SaveButton } from '@/features/saved/save-button';
import type { Dictionary } from '@/i18n/dictionary';
import { ListingArea } from '../search/map-panel';
import { ContactPanel, MobileContactBar } from './contact-panel';
import { ListingFacts } from './listing-facts';
import { ShareListing } from './share-listing';
import { Gallery } from './gallery';

interface ListingDetailViewProps {
  resultsLink: ReactNode;
  listing: Listing;
  locale: Locale;
  t: Dictionary;
  /** Streamed parts that depend on the current time: freshness, dated checks, nearby places. */
  status: ReactNode;
  checks: ReactNode;
  nearby: ReactNode;
}

/** The part of a listing that does not change with time, so it can be prerendered and morph in instantly. */
export function ListingDetailView({
  resultsLink,
  listing,
  locale,
  t,
  status,
  checks,
  nearby,
}: ListingDetailViewProps) {
  const d = t.detail;
  const block = placeName(listing.block, locale);
  const category = t.listing.category[listing.category];
  const title = fill(t.listing.categoryIn, { category, block });
  const n = (value: number) => formatNumber(value, locale);
  const total = listing.photos.length;

  // What a renter asks first, under the name on the cover.
  const glance = [
    ...(listing.gender === 'any' ? [] : [t.listing.gender[listing.gender]]),
    fill(d.facts.floor, { floor: n(listing.floor), floors: n(listing.floors) }),
    fill(t.listing.commute, {
      min: n(listing.commute.minutes),
      place: t.listing.places[listing.commute.to],
    }),
  ];

  return (
    <>
      {resultsLink}

      <div className="mt-2 grid gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-x-12 lg:gap-y-6 xl:grid-cols-[minmax(0,1fr)_26rem]">
        <div className="min-w-0 lg:col-start-1 lg:row-start-1">
          <Gallery
            expandLabel={d.expand}
            allLabel={fill(d.allPhotos, { n: n(total) })}
            closeLabel={d.close}
            unavailable={t.listing.photoUnavailable}
            morphName={`photo-${listing.id}`}
            photos={listing.photos.map((photo) => ({
              url: samplePhoto(photo.url),
              kind: d.photoKind[photo.kind],
            }))}
            photoOf={fill(d.photoOf, { total: n(total) })}
            locale={locale}
            prevLabel={d.prevPhoto}
            nextLabel={d.nextPhoto}
            headline={
              <>
                <h1 className="title-reveal text-[1.75rem] leading-tight font-normal tracking-[-0.03em] md:text-[2.75rem] lg:max-xl:text-[2rem]">
                  {title}
                </h1>
                <p className="mt-1 text-[15px] max-lg:text-pretty md:mt-2 md:pr-24 md:text-base lg:pr-20">
                  {glance.join(' · ')}
                </p>
              </>
            }
          >
            <ShareListing
              title={title}
              t={{
                share: d.share,
                close: d.close,
                copied: d.copied,
                copy: d.copy,
                manual: d.manual,
                openShare: d.openShare,
              }}
            />
            <SaveButton
              id={listing.id}
              place={title}
              t={t.search.save}
              className="absolute top-3 right-3"
            />
          </Gallery>
          {!listing.photos.some((photo) => photo.kind === 'common') && (
            <p className="mt-3 flex items-start gap-2 text-sm">
              <ImageOff
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-muted"
                strokeWidth={1.75}
              />
              {d.noSharedPhoto}
            </p>
          )}
        </div>

        <header className="min-w-0 lg:col-start-1 lg:row-start-2">
          {status}
          <nav aria-label={d.jump.label} className="mt-2 flex flex-wrap gap-x-6 text-[15px]">
            {[
              { target: 'listing-cost', label: d.jump.cost },
              { target: 'listing-checks', label: d.jump.checks },
              { target: 'listing-area', label: d.jump.area },
            ].map(({ target, label }) => (
              <a
                key={target}
                href={`#${target}`}
                className="inline-flex min-h-11 items-center text-navy underline decoration-line-strong underline-offset-[6px] hover:decoration-navy"
              >
                {label}
              </a>
            ))}
          </nav>
        </header>

        <aside className="lg:col-start-2 lg:row-span-3 lg:row-start-1">
          <div className="lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto lg:rounded-lg lg:[scrollbar-width:thin]">
            <ContactPanel listing={listing} locale={locale} t={t} />
          </div>
        </aside>

        <div className="min-w-0 lg:col-start-1 lg:row-start-3">
          <ListingFacts listing={listing} locale={locale} t={t} checks={checks} />

          <Section id="listing-area" title={d.location.title}>
            <p className="mb-5 max-w-[60ch] text-[15px] text-muted">
              {fill(d.location.body, { block })}
            </p>
            <ListingArea
              text={t.search.map}
              block={{
                id: listing.block,
                center: blocks[listing.block].center,
                price: '',
                label: d.searchArea,
                href: `/${locale}/search?area=${blocks[listing.block].area}`,
              }}
            />
          </Section>

          <section aria-labelledby="listing-safety" className="rounded-lg bg-sun-soft p-5 md:p-7">
            <h2 id="listing-safety" className="text-xl tracking-tight text-ink">
              {d.safety.title}
            </h2>
            <p className="mt-2 max-w-[68ch] text-[15px]">
              {[d.safety.visit, d.safety.receipt, d.safety.hold].join(' ')}
            </p>
            <Link
              href={`/${locale}/help?listing=${listing.id}#report`}
              className="mt-2 inline-flex min-h-11 items-center gap-2 text-[15px] text-accent underline underline-offset-4"
            >
              <Flag aria-hidden="true" className="size-4" strokeWidth={1.6} />
              {d.safety.report}
            </Link>
          </section>
        </div>
      </div>

      {nearby}

      <MobileContactBar listing={listing} locale={locale} t={t} />
    </>
  );
}

/** One part of the page under the sheet of facts. */
function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="py-8 md:py-10">
      <h2
        id={id}
        tabIndex={-1}
        className="mb-6 scroll-mt-20 text-2xl tracking-[-0.03em] text-ink md:text-[1.75rem]"
      >
        {title}
      </h2>
      {children}
    </section>
  );
}
