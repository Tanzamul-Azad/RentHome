import { Suspense } from 'react';
import type { Locale } from '@findspace/i18n/locales';
import type { LandingDictionary } from '@/i18n/dictionary';
import { HeroNear } from './hero-near';
import { HeroScenes } from './hero-scenes';
import { LandingSearch, TranslatedSearch } from './landing-search';
import { blockTable, vacantNow } from './near-data';
import './hero.css';

/**
 * Can I find something for me? Three problems and our answers over Dhaka, what is vacant near the
 * visitor at this moment, and the search.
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
      <HeroScenes
        t={l.scenes}
        live={
          <div className="hero-live" role="group" aria-label={l.widget}>
            <HeroNear locale={locale} t={l.live} table={table} initial={vacantNow(table)} />
          </div>
        }
        search={
          <Suspense fallback={<LandingSearch locale={locale} t={t} />}>
            <TranslatedSearch locale={locale} t={t} searchParams={searchParams} />
          </Suspense>
        }
      />
    </section>
  );
}
