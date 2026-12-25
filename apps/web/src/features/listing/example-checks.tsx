import Image from 'next/image';
import Link from 'next/link';
import { checkKinds, costOf, placeName, type ListingCard } from '@renthome/contracts';
import { fill, formatAgo, formatShortDate, formatTaka } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import { FreshChip } from '@renthome/ui/fresh-chip';
import type { Dictionary } from '@/i18n/dictionary';
import { isSample } from '../search/data';
import { examplePlace } from './example-place';
import { samplePhoto } from './sample-photo';

interface Props {
  locale: Locale;
  t: Dictionary;
}

/** How a place earns its place in search, told on one that is vacant now, with its own dates. */
export async function ExampleChecks({ locale, t }: Props) {
  return <Checks locale={locale} t={t} place={await examplePlace()} />;
}

/** Without a place (still loading, or the API is down) the steps stand on their own. */
export function Checks({ locale, t, place }: Props & { place: ListingCard | null }) {
  const s = t.safetyPage;
  const done = new Map(place?.checks.map((check) => [check.kind, new Date(check.at)]));
  return (
    <section
      aria-label={s.checksTitle}
      className="grid overflow-hidden rounded-xl border border-line-strong bg-surface lg:grid-cols-2"
    >
      <div className="relative isolate min-h-72 bg-midnight text-canvas sm:min-h-96">
        {place && (
          <>
            <Image
              src={samplePhoto(place.photoUrl)}
              alt=""
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="-z-20 object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 -z-10 bg-linear-to-t from-midnight/90 to-midnight/0 to-65%"
            />
            <p className="absolute top-4 left-4 rounded-full bg-midnight/80 px-3 py-1 text-[13px] md:top-6 md:left-6">
              {isSample(place.id) ? t.detail.sample : s.demoTitle}
            </p>
            <div className="absolute inset-x-0 bottom-0 p-5 md:p-8">
              <Link
                href={`/${locale}/listing/${place.id}`}
                className="text-2xl tracking-[-0.02em] underline-offset-4 hover:underline md:text-[2rem]"
              >
                {fill(t.listing.categoryIn, {
                  category: t.listing.category[place.category],
                  block: placeName(place.block, locale),
                })}
              </Link>
              <p className="mt-1 text-lg tabular-nums">
                {formatTaka(costOf(place).monthly, locale)} {t.listing.perMonth}
              </p>
            </div>
          </>
        )}
      </div>
      <ol className="divide-y divide-line">
        {checkKinds.map((kind) => {
          const at = done.get(kind);
          return (
            <li
              key={kind}
              className="grid gap-x-6 gap-y-1 px-5 py-6 sm:grid-cols-[5.5rem_minmax(0,1fr)] md:px-8 md:py-7"
            >
              {at && (
                <time
                  dateTime={at.toISOString().slice(0, 10)}
                  className="text-lg text-muted tabular-nums sm:pt-0.5"
                >
                  {formatShortDate(at, locale)}
                </time>
              )}
              <div className="sm:col-start-2">
                <h2 className="text-xl font-medium tracking-[-0.01em]">{s.names[kind]}</h2>
                <p className="mt-1 max-w-[52ch] text-muted">{s[kind]}</p>
              </div>
            </li>
          );
        })}
        <li className="bg-tint-mint px-5 py-5 font-medium text-fresh-ink md:px-8">{s.flowLive}</li>
      </ol>
    </section>
  );
}

/** That place's block: as much of an address as anyone is shown. */
export async function ExampleBlock({ locale }: { locale: Locale }) {
  const place = await examplePlace();
  return place && placeName(place.block, locale);
}

/** When that place's owner last said it is still vacant. */
export async function ExampleFreshness({ locale, t }: Props) {
  const place = await examplePlace();
  if (!place) return null;
  const now = new Date();
  const at = new Date(place.confirmedAt);
  return (
    <FreshChip
      label={fill(t.listing.confirmed, { ago: formatAgo(at, now, locale) })}
      pulse={now.getTime() - at.getTime() < 86_400_000}
    />
  );
}
