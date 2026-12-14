import { connection } from 'next/server';
import { blocks, costOf, SearchResult } from '@renthome/contracts';
import { fill, formatAgo, formatNumber, formatShortDate, formatTaka } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import type { LandingDictionary } from '@/i18n/dictionary';
import { serverGet } from '@/lib/server-api';
import { formatTotal } from '../listing/format-total';
import { samplePhoto } from '../listing/sample-photo';
import { TwoTone } from './two-tone';

/**
 * Streamed in after the motion script starts, so it carries no reveal attributes: the script must
 * not touch it before React hydrates it. The freshest real place, drawn as it reads on a phone. There is no app to install: the site
 * works in the phone's browser and can be added to the home screen, so the copy says exactly that.
 */
export async function LandingPhone({ locale, t }: { locale: Locale; t: LandingDictionary }) {
  await connection();
  const now = new Date();
  const found = await serverGet('/v1/listings?limit=1', SearchResult).catch(() => null);
  const place = found?.results[0];
  const p = t.landing.phone;
  return (
    <section
      className="section phone-sec"
      id="phone"
      data-tint="white"
      aria-labelledby="phone-title"
    >
      <div className="wrap phone-grid">
        <div className="phone-copy">
          <h2 className="h2" id="phone-title">
            <TwoTone text={p.title} />
          </h2>
          <p className="lede">{p.lede}</p>
          <ul className="phone-points">
            {p.points.map((point) => (
              <li key={point.title}>
                <b>{point.title}</b>
                <span>{point.body}</span>
              </li>
            ))}
          </ul>
        </div>
        {place && (
          <PhoneScreen
            locale={locale}
            t={t}
            place={place}
            ago={formatAgo(new Date(place.confirmedAt), now, locale)}
          />
        )}
      </div>
    </section>
  );
}

function PhoneScreen({
  locale,
  t,
  place,
  ago,
}: {
  locale: Locale;
  t: LandingDictionary;
  place: SearchResult['results'][number];
  ago: string;
}) {
  const l = t.listing;
  const c = t.detail.cost;
  const cost = costOf(place);
  const money = (value: number | null) =>
    value === null ? c.unknown : value === 0 ? c.none : formatTaka(value, locale);
  const title = fill(l.categoryIn, {
    category: l.category[place.category],
    block: blocks[place.block].name[locale],
  });
  return (
    <figure
      className="phone"
      role="img"
      aria-label={fill(t.landing.phone.screen, { place: title })}
    >
      <div className="phone-body" aria-hidden="true">
        <div className="phone-photo">
          {/* eslint-disable-next-line @next/next/no-img-element -- a small decorative frame, lazy */}
          <img src={samplePhoto(place.photoUrl)} alt="" loading="lazy" decoding="async" />
          <span className="fresh">
            <span className="dot" />
            {fill(l.confirmed, { ago })}
          </span>
        </div>
        <div className="phone-info">
          <p className="phone-title">{title}</p>
          <p className="phone-price num">
            {formatTotal(cost.monthly, cost.monthlyIsPartial, locale, l.from)}{' '}
            <small>{cost.monthlyIsPartial ? l.perMonthOnly : l.perMonth}</small>
          </p>
          <dl className="phone-cost">
            <div>
              <dt>{c.rent}</dt>
              <dd className="num">{money(place.rent)}</dd>
            </div>
            <div>
              <dt>{c.service}</dt>
              <dd className="num">{money(place.serviceCharge)}</dd>
            </div>
            <div>
              <dt>{c.utilities}</dt>
              <dd className="num">{money(place.utilitiesEstimate)}</dd>
            </div>
          </dl>
          <p className="phone-meta">
            {fill(l.commute, {
              min: formatNumber(place.commute.minutes, locale),
              place: l.places[place.commute.to],
            })}
            <br />
            {cost.moveIn === null
              ? l.moveInUnknown
              : fill(l.moveIn, { amount: formatTaka(cost.moveIn, locale) })}
          </p>
          <ul className="phone-checks">
            {place.checks.slice(0, 2).map((check) => (
              <li key={check.kind} className="ev">
                {fill(l.checks[check.kind], {
                  date: formatShortDate(new Date(check.at), locale),
                })}
              </li>
            ))}
          </ul>
        </div>
        <p className="phone-cta">{t.landing.phone.cta}</p>
      </div>
    </figure>
  );
}
