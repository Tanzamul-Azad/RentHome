import Link from 'next/link';
import { Suspense } from 'react';
import { fill, formatNumber, formatTaka } from '@renthome/i18n/format';
import { locales, type Locale } from '@renthome/i18n/locales';
import type { LandingDictionary } from '@/i18n/dictionary';
import { Hero } from './hero';
import { LandingDeck } from './landing-deck';
import { LandingHunt } from './landing-hunt';
import { campusIds, listed } from './landing-areas';
import { areasData, campusPlaces } from './landing-areas-data';
import { LandingMotion } from './landing-motion';
import { LandingPhone } from './landing-phone';
import { TwoTone } from './two-tone';
import { LandingPricing } from './landing-pricing';
import { PreloaderGate } from './preloader-gate';
import './landing.css';

interface LandingProps {
  locale: Locale;
  t: LandingDictionary;
  searchParams: PageProps<'/[lang]'>['searchParams'];
}

export async function LandingPage({ locale, t, searchParams }: LandingProps) {
  const l = t.landing;
  const { rows, zones, counted } = await areasData(locale);
  const campuses = campusIds.map((id) => ({ id, at: campusPlaces[id], ...l.areas.campuses[id] }));
  const other = locales.find((code) => code !== locale) ?? locale;
  const number = (value: number) => formatNumber(value, locale);
  const href = (path: string) => `/${locale}${path}`;

  return (
    <div className="landing" data-motion="steady" lang={locale}>
      <PreloaderGate />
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

        {/* 2 · Why not just keep asking around? */}
        <LandingHunt locale={locale} t={t} />

        {/* 3 · What is free right now? */}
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

        {/* 4 · Can I trust it? */}
        <section className="statement wrap" data-tint="white">
          <p className="fill" id="fill">
            {l.statement.a}{' '}
            <span className="inl">
              {/* eslint-disable-next-line @next/next/no-img-element -- inline pill photos are sized by the text */}
              <img id="i1" alt="" />
            </span>{' '}
            {l.statement.b} <em>{l.statement.c}</em> {l.statement.d}{' '}
            <span className="inl">
              {/* eslint-disable-next-line @next/next/no-img-element -- inline pill photos are sized by the text */}
              <img id="i2" alt="" />
            </span>{' '}
            {l.statement.e}
          </p>
        </section>

        {/* 5 · How do you check? */}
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
              <span className="fresh">
                <span className="dot" />
                {l.how.focus}
              </span>
            </div>
            <div className="anchor" id="aCost">
              <div className="cost-chip">
                <small>{l.how.cost}</small>
                <b>{formatTaka(18600, locale)}</b>
              </div>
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

        {/* 6 · What is it like inside? */}
        <div className="win-pin" id="winPin">
          <section className="win cine" id="win">
            <div className="win-cw" id="winCityW">
              {/* eslint-disable-next-line @next/next/no-img-element -- full-bleed scene photos, zoomed by the scroll story */}
              <img className="win-city" id="winCity" alt={l.window.city} />
              <div id="winLights" aria-hidden="true" />
            </div>
            <div className="win-shade" />
            <div className="win-glow" id="winGlow" />
            <div className="win-mask" id="winMask">
              {/* eslint-disable-next-line @next/next/no-img-element -- full-bleed scene photos, zoomed by the scroll story */}
              <img className="win-room" id="winRoom" alt={l.window.room} />
              <i className="rl rl-warm" aria-hidden="true" />
              <i className="rl rl-cloud" aria-hidden="true" />
              <span id="motes" aria-hidden="true" />
            </div>
            <h2 className="win-t win-t1" id="winT1">
              {l.window.top}
            </h2>
            <h2 className="win-t win-t2" id="winT2">
              {l.window.bottom}
            </h2>
            <div className="pin pin-a">
              <span className="pt" />
              <span className="ln2" />
              <span className="fresh">
                <span className="dot" />
                {l.window.pinFresh}
              </span>
            </div>
            <div className="pin pin-b">
              <span className="pt" />
              <span className="ln2" />
              <span className="ev">{l.window.pinOwner}</span>
            </div>
            <div className="pin pin-c">
              <span className="pt" />
              <span className="ln2" />
              <span className="ev">{l.window.pinPhotos}</span>
            </div>
          </section>
        </div>

        {/* 7 · Where are rooms free, and how far is that from my campus? */}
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

        {/* 8 · What will it cost in total? */}
        <section className="section budget" id="budget" data-tint="mist">
          <div className="wrap bgrid">
            <div>
              <h2 className="h2" data-reveal="lines">
                <TwoTone text={l.budget.title} />
              </h2>
              <div className="range" data-fade>
                <input
                  type="range"
                  id="rent"
                  min="3000"
                  max="15000"
                  step="50"
                  defaultValue="5800"
                  aria-label={l.budget.range}
                />
                <div className="ticks">
                  <span>{formatTaka(3000, locale)}</span>
                  <span>{formatTaka(9000, locale)}</span>
                  <span>{formatTaka(15000, locale)}</span>
                </div>
              </div>
            </div>
            <div className="receipt" data-fade>
              <p className="meta">{l.budget.moveIn}</p>
              <div className="bignum num" id="total" aria-live="polite">
                {formatTaka(18600, locale)}
              </div>
              <div className="bars">
                <div className="bar">
                  <span>{l.budget.rent}</span>
                  <i>
                    <b id="b1" />
                  </i>
                  <span id="v1">{formatTaka(5800, locale)}</span>
                </div>
                <div className="bar">
                  <span>{l.budget.bills}</span>
                  <i>
                    <b id="b2" />
                  </i>
                  <span id="v2">{formatTaka(1200, locale)}</span>
                </div>
                <div className="bar">
                  <span>{l.budget.advance}</span>
                  <i>
                    <b id="b3" />
                  </i>
                  <span id="v3">{formatTaka(11600, locale)}</span>
                </div>
              </div>
              <p className="kind" id="kind">
                {l.budget.kinds[0]}
              </p>
            </div>
          </div>
        </section>

        {/* 9 · Can I use it on my phone? */}
        <Suspense fallback={null}>
          <LandingPhone locale={locale} t={t} />
        </Suspense>

        {/* 10 · Owners: how do I list? */}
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
                <i>b</i>
                <div>
                  bharaghor<small>{l.owners.smsTitle}</small>
                </div>
              </header>
              <p className="msg in">{l.owners.messages[0]}</p>
              <p className="msg out">{l.owners.messages[1]}</p>
              <p className="msg sys">{l.owners.messages[2]}</p>
            </div>
          </div>
        </section>

        <LandingPricing locale={locale} t={t} />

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
              {t.help.faq.map((item) => (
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
      </main>

      <section className="foot-cta" data-tint="white">
        <div className="wrap">
          <h2 className="display" data-reveal="lines">
            <TwoTone text={l.footer.title} />
          </h2>
          <div className="acts">
            <Link className="btn btn--primary" href={href('/search')}>
              {l.footer.find}
            </Link>
            <Link className="btn btn--ghost" href={href('/list')}>
              {l.footer.list}
            </Link>
          </div>
        </div>
      </section>

      <footer className="foot">
        <div className="wrap">
          <div className="foot-grid">
            <div className="foot-brand">
              <a className="brand" href="#top">
                bhara<i>ghor</i>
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
            <span>{l.footer.copyright}</span>
            <span>{l.footer.credits}</span>
          </div>
        </div>
      </footer>

      <LandingMotion
        locale={locale}
        rows={rows}
        zones={zones}
        campuses={campuses}
        text={{
          free: l.areas.free,
          minutes: l.areas.minutes,
          kinds: l.budget.kinds,
        }}
      />
    </div>
  );
}

function FootCol({
  title,
  links,
}: {
  title: string;
  links: [string | undefined, string, (string | undefined)?][];
}) {
  return (
    <nav className="foot-col" aria-label={title}>
      <h3>{title}</h3>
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
