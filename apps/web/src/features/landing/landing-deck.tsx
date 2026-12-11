import Link from 'next/link';
import { connection } from 'next/server';
import { blocks, costOf } from '@renthome/contracts';
import { sampleListings } from '@renthome/contracts/fixtures';
import { fill, formatAgo, formatNumber, formatShortDate, formatTaka } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import type { LandingDictionary } from '@/i18n/dictionary';

const check = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

/** The five most recently confirmed places, as the prototype's deck cards. Each card opens its listing. */
export async function LandingDeck({ locale, t }: { locale: Locale; t: LandingDictionary }) {
  await connection();
  const now = new Date();
  const listings = sampleListings(now)
    .sort((a, b) => Date.parse(b.confirmedAt) - Date.parse(a.confirmedAt))
    .slice(0, 5);

  return listings.map((listing) => {
    const cost = costOf(listing);
    const block = blocks[listing.block].name[locale];
    const title = fill(t.listing.categoryIn, {
      category: t.listing.category[listing.category],
      block,
    });
    const total = formatTaka(cost.monthly, locale);
    const proofs = [
      ...listing.checks
        .slice(0, 1)
        .map((item) =>
          fill(t.listing.checks[item.kind], { date: formatShortDate(new Date(item.at), locale) }),
        ),
      listing.gender === 'any' ? null : t.listing.gender[listing.gender],
    ].filter((proof) => proof !== null);

    return (
      <article key={listing.id} className="card" data-cursor={t.landing.deck.cursor}>
        <div className="ph">
          {/* eslint-disable-next-line @next/next/no-img-element -- the deck's cards are animated as whole elements; Unsplash serves the sized photo */}
          <img src={listing.photoUrl} alt="" loading="lazy" decoding="async" />
          <span className="fresh">
            <span className="dot" />
            {fill(t.listing.confirmed, {
              ago: formatAgo(new Date(listing.confirmedAt), now, locale),
            })}
          </span>
        </div>
        <div className="body">
          <div className="price num">
            {cost.monthlyIsPartial ? fill(t.listing.from, { amount: total }) : total}{' '}
            <small>{cost.monthlyIsPartial ? t.listing.perMonthOnly : t.listing.perMonth}</small>
          </div>
          <div className="loc">
            <Link
              className="stretch"
              href={`/${locale}/listing/${listing.id}`}
              transitionTypes={['nav-forward']}
            >
              {title}
            </Link>
            {' · '}
            {fill(t.listing.commute, {
              min: formatNumber(listing.commute.minutes, locale),
              place: t.listing.places[listing.commute.to],
            })}
          </div>
          <div className="peek">
            {fill(t.landing.deck.peek, { n: formatNumber(listing.checks.length, locale) })}
          </div>
          <div className="proof">
            {proofs.map((proof) => (
              <span key={proof} className="ev">
                {check}
                {proof}
              </span>
            ))}
          </div>
        </div>
      </article>
    );
  });
}
