import { Suspense } from 'react';
import { Bell, Check, Smartphone } from 'lucide-react';
import { blocks, costOf, placeName, type ListingCard } from '@renthome/contracts';
import { fill, formatAgo } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import { Wordmark } from '@/components/wordmark';
import type { LandingDictionary } from '@/i18n/dictionary';
import { qrMatrix, qrPath } from '@/lib/qr';
import { siteUrl } from '@/lib/site';
import { formatTotal } from '../listing/format-total';
import { freshPlaces } from '../listing/example-place';
import { samplePhoto } from '../listing/sample-photo';
import { AppInstall } from './app-install';
import './landing-app.css';

/**
 * The advert for the app, last on the page. One navy ground; our name, as tall as houses, stands up
 * out of the white footer, and a phone rises behind it with what is vacant now. The app is not out
 * yet, so the stores are named as coming, and the code opens the site on the visitor's phone today.
 */
export function LandingApp({ locale, t }: { locale: Locale; t: LandingDictionary }) {
  const a = t.landing.app;
  return (
    <section className="app" id="app" data-tint="white" aria-labelledby="app-title">
      <div className="wrap app-grid">
        <div className="app-copy">
          <h2 className="h2" id="app-title">
            {a.title}
          </h2>
          <p className="lede">{a.lede}</p>
          <div className="app-now">
            <Code label={a.scan} href={`${siteUrl()}/${locale}`} />
            <div>
              <p className="app-scan">{a.scan}</p>
              <AppInstall install={a.install} how={a.how} />
              <ul className="app-stores">
                {a.stores.map((store) => (
                  <li key={store}>
                    <Smartphone aria-hidden="true" size={18} strokeWidth={1.75} />
                    {fill(a.soon, { store })}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
        <Suspense fallback={null}>
          <Phone locale={locale} t={t} />
        </Suspense>
      </div>
      <p className="app-name" aria-hidden="true">
        <Wordmark tone="dark" />
      </p>
    </section>
  );
}

function Code({ label, href }: { label: string; href: string }) {
  const matrix = qrMatrix(href);
  const size = matrix.length + 4;
  return (
    <svg
      viewBox={`-2 -2 ${size} ${size}`}
      className="app-code"
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
    >
      <path d={qrPath(matrix)} fill="currentColor" />
    </svg>
  );
}

/** Two places in two areas, freshest first, as the app will list them. */
function two(all: ListingCard[]) {
  const areas = new Set<string>();
  return all
    .filter((place) => {
      if (costOf(place).monthlyIsPartial || areas.has(blocks[place.block].area)) return false;
      areas.add(blocks[place.block].area);
      return true;
    })
    .slice(0, 2);
}

async function Phone({ locale, t }: { locale: Locale; t: LandingDictionary }) {
  const found = await freshPlaces();
  const places = two(found?.all ?? []);
  const [first] = places;
  if (!first) return null;
  const a = t.landing.app;
  const l = t.listing;
  const now = new Date();
  const title = (place: ListingCard) =>
    fill(l.categoryIn, {
      category: l.category[place.category],
      block: placeName(place.block, locale),
    });
  const price = (place: ListingCard) => formatTotal(costOf(place).monthly, false, locale, l.from);
  return (
    <div className="app-show" role="img" aria-label={a.screen}>
      <div className="app-phone" aria-hidden="true">
        <div className="app-screen">
          <p className="app-inbox">{a.inbox}</p>
          <ul>
            {places.map((place, i) => (
              <li key={place.id} data-first={i === 0 || undefined}>
                {/* eslint-disable-next-line @next/next/no-img-element -- a small decorative frame, lazy */}
                <img src={samplePhoto(place.photoUrl)} alt="" loading="lazy" decoding="async" />
                <span className="app-place">{title(place)}</span>
                <b className="num">{price(place)}</b>
                <small>
                  {fill(l.confirmed, { ago: formatAgo(new Date(place.confirmedAt), now, locale) })}
                </small>
                {i === 0 && <span className="app-cta">{a.cta}</span>}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="app-alert" aria-hidden="true">
        <p>
          <Bell size={16} strokeWidth={2} />
          bharaghor
        </p>
        <b>{title(first)}</b>
        <span className="num">
          {price(first)} {l.perMonth}
        </span>
        <em>
          <Check size={15} strokeWidth={2.5} />
          {a.match}
        </em>
      </div>
    </div>
  );
}
