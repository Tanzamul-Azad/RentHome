import Link from 'next/link';
import type { ReactNode } from 'react';
import {
  ArrowLeft,
  Bath,
  Bike,
  Building2,
  Bus,
  DoorClosed,
  Flag,
  Footprints,
  MapPin,
  Mars,
  Ruler,
  Users,
  Venus,
  type LucideIcon,
} from 'lucide-react';
import { blocks, type ListingDetail as Listing, type TravelMode } from '@renthome/contracts';
import { fill, formatClock, formatNumber } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import type { Dictionary } from '@/i18n/dictionary';
import { usingSampleData } from '../search/data';
import { ContactPanel, MobileContactBar } from './contact-panel';
import { featureIcon } from './feature-icons';
import { Gallery } from './gallery';

const modeIcon: Record<TravelMode, LucideIcon> = { walk: Footprints, rickshaw: Bike, bus: Bus };

interface ListingDetailViewProps {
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
  listing,
  locale,
  t,
  status,
  checks,
  nearby,
}: ListingDetailViewProps) {
  const d = t.detail;
  const block = blocks[listing.block].name[locale];
  const category = t.listing.category[listing.category];
  const title = fill(t.listing.categoryIn, { category, block });
  const n = (value: number) => formatNumber(value, locale);
  const total = listing.photos.length;

  const facts: { icon: LucideIcon; text: string }[] = [
    {
      icon: Building2,
      text: fill(d.facts.floor, { floor: n(listing.floor), floors: n(listing.floors) }),
    },
    {
      icon: Bath,
      text: listing.bathroom === 'attached' ? d.facts.bathAttached : d.facts.bathShared,
    },
    ...(listing.roomShare
      ? [{ icon: Users, text: fill(d.facts.share, { n: n(listing.roomShare) }) }]
      : []),
    ...(listing.sizeSqft
      ? [{ icon: Ruler, text: fill(d.facts.size, { n: n(listing.sizeSqft) }) }]
      : []),
    {
      icon: DoorClosed,
      text: listing.gateClosesAt
        ? fill(d.facts.gate, { time: formatClock(listing.gateClosesAt, locale) })
        : d.facts.noGate,
    },
  ];

  return (
    <>
      <Link
        href={`/${locale}/search`}
        transitionTypes={['nav-back']}
        className="inline-flex min-h-11 items-center gap-2 py-2 text-sm text-muted hover:text-ink"
      >
        <ArrowLeft aria-hidden="true" className="size-4" strokeWidth={1.75} />
        {d.back}
      </Link>

      <div className="mt-2 grid gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-x-12 lg:gap-y-6 xl:grid-cols-[minmax(0,1fr)_26rem]">
        <div className="min-w-0 lg:col-start-1 lg:row-start-2">
          <Gallery
            morphName={`photo-${listing.id}`}
            photos={listing.photos.map((photo, i) => ({
              url: photo.url,
              alt: `${d.photoKind[photo.kind]}: ${fill(d.photoOf, { n: n(i + 1), total: n(total) })}`,
            }))}
            photoOf={fill(d.photoOf, { total: n(total) })}
            locale={locale}
            prevLabel={d.prevPhoto}
            nextLabel={d.nextPhoto}
          />
          {usingSampleData && <p className="mt-3 text-[13px] text-muted">{d.sample}</p>}
        </div>

        <header className="min-w-0 lg:col-start-1 lg:row-start-1">
          <h1 className="text-[2rem] leading-tight font-normal tracking-[-0.03em] md:text-[2.75rem]">
            {title}
          </h1>
          {status}
        </header>

        <aside className="lg:col-start-2 lg:row-span-3 lg:row-start-1">
          <div className="lg:sticky lg:top-24">
            <ContactPanel listing={listing} locale={locale} t={t} />
          </div>
        </aside>

        <div className="flex min-w-0 flex-col gap-12 lg:col-start-1 lg:row-start-3">
          <Section title={d.checks.title}>
            {checks}
            <Link
              href={`/${locale}/safety`}
              className="mt-4 inline-flex min-h-11 items-center text-sm text-navy underline underline-offset-4"
            >
              {d.checks.how}
            </Link>
          </Section>

          <Section title={d.facts.title}>
            <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {listing.gender !== 'any' && (
                <Fact icon={listing.gender === 'female' ? Venus : Mars}>
                  {t.listing.gender[listing.gender]}
                </Fact>
              )}
              {facts.map((fact) => (
                <Fact key={fact.text} icon={fact.icon}>
                  {fact.text}
                </Fact>
              ))}
            </ul>
            <h3 className="mt-8 text-sm text-muted">{d.included}</h3>
            <ul className="mt-3 grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {listing.features.map((feature) => (
                <Fact key={feature} icon={featureIcon[feature]}>
                  {t.listing.features[feature]}
                </Fact>
              ))}
            </ul>
            <h3 className="mt-8 text-sm text-muted">{d.rules.title}</h3>
            <ul className="mt-3 grid gap-x-8 gap-y-2 sm:grid-cols-2">
              {listing.rules.map((rule) => (
                <li
                  key={rule}
                  className="flex items-baseline gap-3 text-[15px] before:size-1.5 before:shrink-0 before:translate-y-[-2px] before:rounded-full before:bg-line-strong"
                >
                  {d.rules[rule]}
                </li>
              ))}
            </ul>
          </Section>

          <Section title={d.commute.title}>
            <ul className="flex flex-col gap-3">
              {listing.commutes.map((commute) => (
                <Fact key={commute.to} icon={modeIcon[commute.mode]}>
                  {fill(d.commute.line, {
                    min: n(commute.minutes),
                    mode: d.commute[commute.mode],
                    place: t.listing.places[commute.to],
                  })}
                </Fact>
              ))}
            </ul>
            <p className="mt-3 text-[13px] text-muted">{d.commute.note}</p>
            <h3 className="mt-8 text-sm text-muted">{d.location.title}</h3>
            <p className="mt-3 flex max-w-[60ch] gap-3 text-[15px]">
              <MapPin
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0 text-muted"
                strokeWidth={1.5}
              />
              {fill(d.location.body, { block })}
            </p>
          </Section>

          <Section title={d.safety.title}>
            <ol className="flex max-w-[60ch] flex-col gap-3 text-[15px]">
              {[d.safety.visit, d.safety.receipt, d.safety.hold].map((line, i) => (
                <li key={line} className="flex gap-3">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-subtle text-[13px] text-on-subtle tabular-nums">
                    {n(i + 1)}
                  </span>
                  {line}
                </li>
              ))}
            </ol>
            <Link
              href={`/${locale}/help#report`}
              className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm text-muted underline underline-offset-4 hover:text-ink"
            >
              <Flag aria-hidden="true" className="size-4" strokeWidth={1.5} />
              {d.safety.report}
            </Link>
          </Section>
        </div>
      </div>

      {nearby}

      <MobileContactBar listing={listing} locale={locale} t={t} />
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-line pt-8">
      <h2 className="mb-5 text-xl font-normal tracking-[-0.01em]">{title}</h2>
      {children}
    </section>
  );
}

function Fact({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3 text-[15px]">
      <Icon aria-hidden="true" className="size-5 shrink-0 text-muted" strokeWidth={1.5} />
      {children}
    </li>
  );
}
