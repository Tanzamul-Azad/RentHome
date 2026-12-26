import { areaIds, areas } from '@renthome/contracts';
import Link from 'next/link';
import { Suspense } from 'react';
import { fill, formatNumber } from '@renthome/i18n/format';
import { locales, type Locale } from '@renthome/i18n/locales';
import { BrandMark, BrandText, Wordmark } from '@/components/wordmark';
import { FooterLegal } from '@/components/footer-legal';
import type { LandingDictionary } from '@/i18n/dictionary';
import { Hero } from './hero';
import { ExampleCost, ExampleFresh } from './how-example';
import { LandingAdvert } from './landing-advert';
import { LandingApp } from './landing-app';
import { LandingBudget } from './landing-budget';
import { LandingDeck } from './landing-deck';
import { campusIds, listed } from './landing-areas';
import { areasData, campusPlaces } from './landing-areas-data';
import { LandingMotion } from './landing-motion';
import { TwoTone } from './two-tone';
import { LandingPricing } from './landing-pricing';
import { LandingVoices } from './landing-voices';
import { PreloaderGate } from './preloader-gate';
import './landing.css';

interface LandingProps {
  locale: Locale;
  t: LandingDictionary;
  searchParams: PageProps<'/[lang]'>['searchParams'];
}

export function LandingPage({ locale, t, searchParams }: LandingProps) {
  const l = t.landing;
  const rows = areaIds.map((id) => ({ id, name: areas[id][locale] }));
  const other = locales.find((code) => code !== locale) ?? locale;
  const number = (value: number) => formatNumber(value, locale);
  const href = (path: string) => `/${locale}${path}`;

  return (
    <div className="landing" data-motion="steady" lang={locale}>
      <PreloaderGate name={t.common.brand} />
      <div className="tints" aria-hidden="true">
        {(['white', 'sky', 'mint', 'mist'] as const).map((tint) => (
          <i
            key={tint}
            data-tint={tint}
            style={{ background: `var(--tint-${tint})` }}
            className={tint === 'white' ? 'on' : undefined}
          />
        ))}
      </div>
      <div className="cursor" aria-hidden="true">
        <span>{l.deck.cursor}</span>
      </div>

      <main id="main">
        {/* 1 · Hero: can I find something for me? */}
        <Hero locale={locale} t={t} searchParams={searchParams} />

        {/* 2 · What is free right now? */}
        <section className="deck-sec" id="deck" data-tint="white">
          <div className="deck-head wrap">
            <h2 className="h2" data-reveal="words">
              {l.deck.title}
            </h2>
          </div>
          <Suspense fallback={<div className="wrap deck-skeleton" aria-busy="true" />}>
            <LandingDeck locale={locale} t={t} />
          </Suspense>
        </section>

        {/* 3 · How do you check? */}
        <section className="how" id="how">
          <div className="how-stage" id="howStage">
            <div className="how-sky" aria-hidden="true" />
            <div className="how-sky how-dusk" aria-hidden="true" />
            <canvas
              id="bld"
              role="img"
              aria-label={l.how.canvas}
              data-drag={l.how.drag}
              data-open={l.how.open}
              data-lamp={l.how.lamp}
            />
            <div className="how-haze left" aria-hidden="true" />
            <div className="how-haze right" aria-hidden="true" />
            <p className="how-hint" aria-hidden="true">
              {l.how.hint}
            </p>
            <div className="how-fallback">
              {/* eslint-disable-next-line @next/next/no-img-element -- shown only when 3D is off */}
              <img id="howImg" alt={l.how.fallback} />
            </div>
            {[0, 1, 2].map((i) => (
              <div key={i} className="anchor" id={`aTag${i}`}>
                <span className="tag">{l.how.tag}</span>
              </div>
            ))}
            <div className="anchor" id="aFocus">
              <Suspense fallback={null}>
                <ExampleFresh locale={locale} t={t} />
              </Suspense>
            </div>
            <div className="anchor" id="aCost">
              <Suspense fallback={null}>
                <ExampleCost locale={locale} t={t} />
              </Suspense>
            </div>
            <div className="how-progress" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => (
                <i key={i}>
                  <b />
                </i>
              ))}
            </div>
          </div>
          {l.how.steps.map((step, i) => (
            <div
              key={step.title}
              className="how-step"
              data-tint={['sky', 'white', 'mint', 'mist'][i]}
            >
              <div className="wrap">
                <div className="how-txt">
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </div>
              </div>
            </div>
          ))}
        </section>

        {/* 4 · Where are rooms free, and how far is that from my campus? */}
        <Suspense
          fallback={
            <section id="areas" className="section" data-tint="sky" aria-busy="true">
              <div className="wrap areas-grid">
                <h2 className="h2">
                  <TwoTone text={l.areas.title} />
                </h2>
                <div className="map-card" />
              </div>
            </section>
          }
        >
          <LiveAreas locale={locale} t={t} />
        </Suspense>

        {/* 5 · What will it cost in total? */}
        <Suspense fallback={null}>
          <LandingBudget locale={locale} t={t} />
        </Suspense>

        {/* 6 · Owners: how do I list? */}
        <section className="section" id="owners" data-tint="mint">
          <div className="wrap own">
            <div>
              <h2 className="h2" data-reveal="lines">
                <TwoTone text={l.owners.title} />
              </h2>
              <ol data-fade tabIndex={0}>
                {l.owners.steps.map((step, i) => (
                  <li key={step}>
                    <span>{number(i + 1)}</span>
                    {step}
                  </li>
                ))}
              </ol>
              <Link className="btn btn--primary" href={href('/list')}>
                {l.owners.cta}
              </Link>
            </div>
            <div className="sms" id="sms" role="img" aria-label={l.owners.sms}>
              <header>
                <BrandMark />
                <div>
                  <BrandText name={t.common.brand} />
                  <small>{l.owners.smsTitle}</small>
                </div>
              </header>
              <p className="msg in">{l.owners.messages[0]}</p>
              <p className="msg out">{l.owners.messages[1]}</p>
              <p className="msg sys">{l.owners.messages[2]}</p>
            </div>
          </div>
        </section>

        {/* 7 · What does it cost me to use? */}
        <LandingPricing locale={locale} t={t} />

        {/* 8 · How did it go for others? */}
        <Suspense fallback={null}>
          <LandingVoices locale={locale} t={t} />
        </Suspense>

        {/* 9 · What now? */}
        <LandingAdvert locale={locale} t={t} />

        {/* 10 · What else should I know? */}
        <section className="section wrap faq-sec" id="faq" data-tint="white">
          <div className="faqg">
            <div className="faq-side">
              <h2 className="h2" data-reveal="words">
                <TwoTone text={l.faq.title} />
              </h2>
              <p className="faq-lede" data-fade>
                {l.faq.lede}
              </p>
              <p className="faq-help" data-fade>
                {l.faq.helpTitle}{' '}
                <Link className="link" href={href('/help')}>
                  {l.faq.helpCta}
                </Link>
              </p>
            </div>
            <div className="faq" id="faqList">
              {t.help.faq.slice(0, 5).map((item) => (
                <details key={item.q}>
                  <summary>
                    <span className="q">{item.q}</span>
                    <i className="chev" aria-hidden="true" />
                  </summary>
                  <div className="ans">
                    <p>{item.a}</p>
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* 11 · Can I have it on my phone? */}
        <LandingApp locale={locale} t={t} />
      </main>

      <footer className="foot">
        <div className="wrap">
          <div className="foot-grid">
            <div className="foot-brand">
              <a className="brand" href="#top">
                <Wordmark name={t.common.brand} />
              </a>
              <p>{l.footer.brand}</p>
              <div className="lang" role="group" aria-label={l.footer.language}>
                {locales.map((code) =>
                  code === locale ? (
                    <span key={code} className="on" aria-current="true" lang={code}>
                      {code === 'bn' ? 'বাংলা' : 'English'}
                    </span>
                  ) : (
                    <button
                      key={code}
                      type="submit"
                      form={`search-${locale}`}
                      formAction={`/${other}`}
                      lang={code}
                    >
                      {t.common.switchLanguage}
                    </button>
                  ),
                )}
              </div>
            </div>
            <div className="foot-cols">
              <FootCol
                title={l.footer.renters}
                links={[
                  [l.footer.rentersLinks[0], href('/search')],
                  [t.saved.title, href('/me/saved')],
                  [l.footer.rentersLinks[1], '#budget'],
                  [l.footer.rentersLinks[2], href('/safety')],
                ]}
              />
              <FootCol
                title={l.footer.owners}
                links={[
                  [l.footer.ownersLinks[0], href('/list')],
                  [t.nav.account.host, href('/host')],
                  [t.nav.pricing, '#pricing'],
                  [l.footer.ownersLinks[1], href('/help#report')],
                ]}
              />
              <FootCol
                title={l.footer.areasTitle}
                links={[
                  ...rows
                    .slice(0, 6)
                    .map((row): [string, string] => [row.name, href(`/search?area=${row.id}`)]),
                  [fill(l.areas.all, { n: number(rows.length) }), href('/search')],
                ]}
              />
              <FootCol
                title={l.footer.company}
                brand={t.common.brand}
                links={[
                  [l.footer.companyLinks[0], href('/about')],
                  [l.footer.companyLinks[1], href('/help')],
                  [l.footer.companyLinks[2], href('/signin')],
                  [l.footer.companyLinks[3], href('/terms')],
                  [l.footer.companyLinks[4], href('/privacy')],
                ]}
              />
            </div>
          </div>
          <div className="foot-legal">
            <FooterLegal t={t} />
          </div>
        </div>
      </footer>
    </div>
  );
}

function FootCol({
  title,
  brand,
  links,
}: {
  title: string;
  brand?: string;
  links: [string | undefined, string, (string | undefined)?][];
}) {
  return (
    <nav className="foot-col" aria-label={title}>
      <h3>{brand ? <BrandText name={brand} text={title} /> : title}</h3>
      <ul>
        {links.map(([label, to, note]) => (
          <li key={to + label}>
            {to.startsWith('#') ? (
              <a href={to}>{label}</a>
            ) : (
              <Link href={to}>
                {label}
                {note && <small>{note}</small>}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}

async function LiveAreas({ locale, t }: Pick<LandingProps, 'locale' | 't'>) {
  const l = t.landing;
  const number = (value: number) => formatNumber(value, locale);
  const href = (path: string) => '/' + locale + path;
  const { rows, zones, counted } = await areasData(locale);
  const campuses = campusIds.map((id) => ({ id, at: campusPlaces[id], ...l.areas.campuses[id] }));

  return (
    <>
      {' '}
      <section className="section" id="areas" data-tint="sky">
        <div className="wrap areas-grid">
          <div className="areas-copy">
            <h2 className="h2" data-reveal="lines">
              <TwoTone text={l.areas.title} />
            </h2>
            <div className="campus" id="campus" role="group" aria-label={l.areas.campusLabel}>
              {campuses.map((campus, i) => (
                <button
                  key={campus.id}
                  type="button"
                  data-c={i}
                  className={i === 0 ? 'on' : undefined}
                  aria-pressed={i === 0}
                >
                  {campus.name === campus.short ? (
                    campus.name
                  ) : (
                    <>
                      <span className="cl">{campus.name}</span>
                      <span className="cs" aria-hidden="true">
                        {campus.short}
                      </span>
                    </>
                  )}
                </button>
              ))}
            </div>
            <div className="hl area-list" id="areaList">
              {rows.map((row, i) => {
                const minutes = row.minutes[campusIds[0]];
                return (
                  <button
                    key={row.id}
                    type="button"
                    className={i === 0 ? 'hl-row on' : 'hl-row'}
                    data-area={row.id}
                    aria-pressed={i === 0}
                    hidden={i >= listed.wide}
                  >
                    <span className="n">
                      {!counted ? null : row.vacant > 0 ? (
                        <span className="live">
                          <i />
                          {fill(l.areas.free, { n: number(row.vacant) })}
                        </span>
                      ) : (
                        l.areas.soon
                      )}
                    </span>
                    <span className="t">{row.name}</span>
                    <b className="s" data-min>
                      {minutes ? fill(l.areas.minutes, { n: number(minutes) }) : null}
                    </b>
                  </button>
                );
              })}
            </div>
            <p className="note">
              {l.areas.note}{' '}
              <Link href={href('/search')}>{fill(l.areas.all, { n: number(rows.length) })}</Link>
            </p>
          </div>
          <div className="map-card" id="mapCard">
            <div id="map" role="region" aria-label={l.areas.map} />
            <div className="map-legend" aria-hidden="true">
              <span>
                <i className="lg-dot" />
                {l.areas.legendFree}
              </span>
              <span>
                <i className="lg-uni" />
                {l.areas.legendCampus}
              </span>
            </div>
          </div>
        </div>
      </section>
      <LandingMotion
        locale={locale}
        rows={rows}
        zones={zones}
        campuses={campuses}
        text={{
          free: l.areas.free,
          minutes: l.areas.minutes,
        }}
      />
    </>
  );
}
