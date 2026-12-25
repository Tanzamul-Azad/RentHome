import { Suspense } from 'react';
import type { Locale } from '@renthome/i18n/locales';
import type { LandingDictionary } from '@/i18n/dictionary';
import { HeroNear } from './hero-near';
import { HeroScenes } from './hero-scenes';
import { LandingSearch, TranslatedSearch } from './landing-search';
import { blockTable, namedPlaces, vacantNow } from './near-data';
import './hero.css';

/**
 * Can I find something for me? The motto over Dhaka, what is vacant near the visitor at this
 * moment, and the search.
 */
export function Hero({
  locale,
  t,
  searchParams,
}: {
  locale: Locale;
  t: LandingDictionary;
  searchParams: PageProps<'/[lang]'>['searchParams'];
}) {
  const l = t.landing.hero;
  const table = blockTable(locale);
  return (
    <section className="hero" id="top" data-tint="white">
      <HeroScenes line1={l.line1} line2={l.line2} t={l.scenes} />
      <div className="hero-copy wrap">
        <div className="hero-live" role="group" aria-label={l.widget}>
          <HeroNear
            locale={locale}
            t={l.live}
            places={namedPlaces(locale)}
            table={table}
            initial={vacantNow(table)}
          />
        </div>
        <p className="hero-body">{l.body}</p>
        <Suspense fallback={<LandingSearch locale={locale} t={t} />}>
          <TranslatedSearch locale={locale} t={t} searchParams={searchParams} />
        </Suspense>
      </div>
    </section>
  );
}
