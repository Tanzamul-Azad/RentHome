import Link from 'next/link';
import { Suspense } from 'react';
import { areaIds, areas as areaNames, blocks, type AreaId } from '@renthome/contracts';
import { fill, formatNumber, formatTaka } from '@renthome/i18n/format';
import { locales, type Locale } from '@renthome/i18n/locales';
import type { LandingDictionary } from '@/i18n/dictionary';
import { findListingShell, listingIds } from '../listing/data';
import { Emph } from './emph';
import { LandingDeck } from './landing-deck';
import { commuteMinutes } from './landing-media';
import { LandingMotion } from './landing-motion';
import { PreloaderGate } from './preloader-gate';
import './landing.css';

interface LandingProps {
  locale: Locale;
  t: LandingDictionary;
}

/** Vacant places per area, from the same listings search shows. */
function vacantByArea(): Record<AreaId, number> {
  const counts: Record<AreaId, number> = { rampura: 0, banasree: 0, aftabnagar: 0 };
  for (const id of listingIds()) {
    const listing = findListingShell(id);
    if (listing) counts[blocks[listing.block].area] += 1;
  }
  return counts;
}

const trustIcons = [
  <path key="check" d="M20 6 9 17l-5-5" />,
  <g key="calendar">
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <path d="M16 3v4M8 3v4M3 11h18" />
  </g>,
  <path key="taka" d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />,
  <path key="shield" d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
];

export function LandingPage({ locale, t }: LandingProps) {
  const l = t.landing;
  const vacant = vacantByArea();
  const total = listingIds().length;
  const other = locales.find((code) => code !== locale) ?? locale;
  const number = (value: number) => formatNumber(value, locale);
  const href = (path: string) => `/${locale}${path}`;

  return (
    <div className="landing" data-motion="steady" lang={locale}>
      <PreloaderGate />
      <div className="tints" aria-hidden="true">
        {(['white', 'sky', 'warm', 'mint', 'plaster'] as const).map((tint) => (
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

      <header className="nav">
        <div className="wrap">
          <a className="brand" href="#top" aria-label={l.nav.home}>
            bhara<i>ghor</i>
          </a>
          <nav aria-label={l.nav.label}>
            <a href="#deck">{l.nav.rooms}</a>
            <a href="#how">{l.nav.how}</a>
            <a href="#areas">{l.nav.areas}</a>
            <a href="#owners">{l.nav.owners}</a>
          </nav>
          <Link className="btn btn--primary" href={href('/list')}>
            {l.nav.listFree}
          </Link>
        </div>
      </header>

      <main id="main">
        {/* 1 · Hero: can I find something for me? */}
        <section className="hero" id="top" data-tint="white">
          <div className="stage-in cine" id="stageIn">
            <video id="heroVid" muted autoPlay loop playsInline preload="auto" />
            <div className="shade" />
          </div>
          <div className="hero-copy">
            <div className="wrap">
              <h1 className="display hero-h" aria-label={l.hero.label}>
                {l.hero.rotateFirst ? (
                  <>
                    <span className="ln" aria-hidden="true">
                      <em className="rot" data-rotate={l.hero.rotate.join('|')}>
                        <span className="word">{l.hero.rotate[0]}</span>
                      </em>
                    </span>
                    <span className="ln" aria-hidden="true">
                      <span className="t">{l.hero.lead}</span>
                    </span>
                  </>
                ) : (
                  <>
                    <span className="ln" aria-hidden="true">
                      <span className="t">{l.hero.lead}</span>
                    </span>
                    <span className="ln" aria-hidden="true">
                      <em className="rot" data-rotate={l.hero.rotate.join('|')}>
                        <span className="word">{l.hero.rotate[0]}</span>
                      </em>
                    </span>
                  </>
                )}
              </h1>
              <div className="hero-side">
                <div className="dateline hero-in">
                  <i className="dl-rule" aria-hidden="true" />
                  <span className="dl-place">{l.hero.place}</span>
                  <span className="dl-meta">
                    <time id="dhakaNow">{l.hero.now}</time>
                    <span aria-hidden="true">·</span>
                    <span>{l.hero.coords}</span>
                  </span>
                </div>
                <p className="hero-in">{l.hero.body}</p>
              </div>
            </div>
            <div className="wrap">
              <div className="search" id="search">
                <div className="tabs" id="tabs">
                  <span className="pill" />
                  {l.hero.types.map((label, i) => (
                    <button
                      key={label}
                      type="button"
                      data-type={['seat', 'room', 'mess', 'flat'][i]}
                      className={i === 0 ? 'on' : undefined}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="fields">
                  <div className="f">
                    <label>{l.hero.near}</label>
                    <span>{l.hero.nearValue}</span>
                  </div>
                  <div className="f">
                    <label>{l.hero.budget}</label>
                    <span>{fill(l.hero.budgetValue, { amount: formatTaka(7000, locale) })}</span>
                  </div>
                  <div className="f">
                    <label>{l.hero.for}</label>
                    <span>{l.hero.forValue}</span>
                  </div>
                  <div className="f">
                    <label>{l.hero.moveIn}</label>
                    <span>{l.hero.moveInValue}</span>
                  </div>
                  <Link
                    className="btn btn--primary go"
                    id="heroGo"
                    href={href('/search?type=seat&max=7000&women=1')}
                  >
                    <span className="go-t">{l.hero.search}</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2 · What is free right now? */}
        <section className="deck-sec" id="deck" data-tint="white">
          <div className="deck-head wrap">
            <h2 className="h2" data-reveal="words">
              <Emph text={l.deck.title} />
            </h2>
            <p className="meta" data-fade data-phone={l.deck.hintPhone}>
              {l.deck.hint}
            </p>
          </div>
          <div className="deck" id="deckEl">
            <Suspense>
              <LandingDeck locale={locale} t={t} />
            </Suspense>
          </div>
          <div className="wrap deck-more">
            <Link className="btn-more" href={href('/search')}>
              {fill(l.deck.more, { n: number(total) })} <span aria-hidden="true">→</span>
            </Link>
          </div>
        </section>

        {/* 3 · Can I trust it? */}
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

        {/* 4 · How do you check? */}
        <section className="how" id="how">
          <div className="how-stage" id="howStage">
            <canvas id="bld" aria-label={l.how.canvas} />
            <div className="how-fallback">
              {/* eslint-disable-next-line @next/next/no-img-element -- shown only when 3D is off */}
              <img id="howImg" alt={l.how.fallback} />
            </div>
            <div className="float paper" data-speed=".5" style={{ left: '7%', top: '16%' }}>
              {l.how.tag}
            </div>
            <div className="float paper" data-speed=".25" style={{ left: '46%', bottom: '6%' }}>
              {l.how.tag}
            </div>
            <div className="float token" data-speed=".4" style={{ right: '7%', top: '14%' }}>
              <svg
                width="26"
                height="26"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m15.5 7.5 2.3 2.3a1 1 0 0 0 1.4 0l2.1-2.1a1 1 0 0 0 0-1.4L19 4" />
                <path d="m21 2-9.6 9.6" />
                <circle cx="7.5" cy="15.5" r="5.5" />
              </svg>
            </div>
            <div className="float bubble" data-speed=".6" style={{ left: '8%', bottom: '16%' }}>
              {l.how.bubble}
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
              data-tint={['sky', 'warm', 'mint', 'plaster'][i]}
            >
              <div className="wrap">
                <div className="how-txt">
                  <span className="n">
                    {number(0)}
                    {number(i + 1)} / {number(0)}
                    {number(4)}
                  </span>
                  <h3 data-reveal="lines">
                    <Emph text={step.title} className="" />
                  </h3>
                  <p data-fade>{step.body}</p>
                </div>
              </div>
            </div>
          ))}
        </section>

        {/* 5 · What is it like inside? */}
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
              <Emph text={l.window.top} className="" />
            </h2>
            <h2 className="win-t win-t2" id="winT2">
              <Emph text={l.window.bottom} className="" />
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

        {/* 6 · Where are rooms free, and how far is that from my campus? */}
        <section className="section" id="areas" data-tint="sky">
          <div className="wrap areas-grid">
            <div className="areas-copy">
              <h2 className="h2" data-reveal="lines">
                <Emph text={l.areas.title} />
              </h2>
              <div className="campus" id="campus" role="group" aria-label={l.areas.campusLabel}>
                {l.areas.campuses.map((campus, i) => (
                  <button
                    key={campus.short}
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
                {areaIds.map((area, i) => {
                  const count = vacant[area];
                  return (
                    <button
                      key={area}
                      type="button"
                      className={i === 0 ? 'hl-row on' : 'hl-row'}
                      data-i={i}
                      aria-pressed={i === 0}
                    >
                      <span className="n">
                        {count > 0 ? (
                          <span className="live">
                            <i />
                            {fill(l.areas.free, { n: number(count) })}
                          </span>
                        ) : (
                          l.areas.soon
                        )}
                      </span>
                      <span className="t">
                        {area === 'aftabnagar' ? (
                          <em>{areaNames[area][locale]}</em>
                        ) : (
                          areaNames[area][locale]
                        )}
                      </span>
                      <span className="s">
                        <b data-min={commuteMinutes[0]?.[i] ?? 0}>
                          {fill(l.areas.minutes, { n: number(commuteMinutes[0]?.[i] ?? 0) })}
                        </b>
                        <span className="at">{l.areas.at}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="note">
                {l.areas.note}
                <span className="ph-only">{l.areas.notePhone}</span>
                {l.areas.noteRest}
              </p>
            </div>
            <div className="map-card" id="mapCard">
              <div id="map" aria-label={l.areas.map} />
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

        {/* 7 · What will it cost in total? */}
        <section className="section budget" id="budget" data-tint="warm">
          <div className="wrap bgrid">
            <div>
              <h2 className="h2" data-reveal="lines">
                <Emph text={l.budget.title} />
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

        {/* 8 · Gallery */}
        <section className="section" id="gallery" data-tint="plaster">
          <div className="wrap">
            <div className="sec-head">
              <h2 className="h2" data-reveal="words">
                <Emph text={l.gallery.title} />
              </h2>
              <p className="lede" data-fade>
                {l.gallery.lede}
              </p>
            </div>
            <div className="gcols" id="gcols">
              <div className="gcol" data-speed="-18" />
              <div className="gcol" data-speed="10" />
              <div className="gcol" data-speed="-30" />
            </div>
          </div>
        </section>

        {/* 9 · Owners: how do I list? */}
        <section className="section" id="owners" data-tint="mint">
          <div className="wrap own">
            <div>
              <h2 className="h2" data-reveal="lines">
                <Emph text={l.owners.title} />
              </h2>
              <ol data-fade>
                {l.owners.steps.map((step, i) => (
                  <li key={step}>
                    <span>
                      {number(0)}
                      {number(i + 1)}
                    </span>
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

        <section className="section wrap faq-sec" id="faq" data-tint="white">
          <div className="faqg">
            <div className="faq-side">
              <h2 className="h2" data-reveal="words">
                <Emph text={l.faq.title} />
              </h2>
              <p className="faq-lede" data-fade>
                {l.faq.lede}
              </p>
              <div className="faq-topics" id="faqTopics" role="group" aria-label={l.faq.filter}>
                {(['all', 'renting', 'money', 'safety', 'listers'] as const).map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    data-t={topic}
                    className={topic === 'all' ? 'on' : undefined}
                    aria-pressed={topic === 'all'}
                  >
                    {l.faq.topics[topic]}
                  </button>
                ))}
              </div>
              <div className="faq-help" data-fade>
                <b>{l.faq.helpTitle}</b>
                <span>{l.faq.helpBody}</span>
                <Link className="btn btn--primary" href={href('/help')}>
                  {l.faq.helpCta}
                </Link>
              </div>
            </div>
            <div className="faq" id="faqList">
              {t.help.faq.map((item) => (
                <details key={item.q} data-topic={item.topic}>
                  <summary>
                    <span className="q">{item.q}</span>
                    <span className="tp">
                      {l.faq.topics[item.topic as keyof typeof l.faq.topics]}
                    </span>
                    <i className="pm" aria-hidden="true" />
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

      <footer className="foot" data-tint="white">
        <div className="wrap">
          <div className="foot-cta">
            <h2 className="display" data-reveal="lines">
              <Emph text={l.footer.title} />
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
          <ul className="foot-trust" aria-label={l.footer.trustLabel}>
            {l.footer.trust.map((item, i) => (
              <li key={item.title}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  {trustIcons[i]}
                </svg>
                <span>
                  <b>{item.title}</b>
                  {item.body}
                </span>
              </li>
            ))}
          </ul>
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
                    <Link key={code} href={`/${other}`} lang={code} hrefLang={code}>
                      {code === 'bn' ? 'বাংলা' : 'English'}
                    </Link>
                  ),
                )}
              </div>
              <div className="foot-contact">
                <Link className="btn btn--ghost" href={href('/help')}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.5A8.4 8.4 0 1 1 21 11.5z" />
                  </svg>
                  {l.footer.help}
                </Link>
                <span>{l.footer.helpNote}</span>
              </div>
            </div>
            <div className="foot-cols">
              <FootCol
                title={l.footer.renters}
                links={[
                  [l.footer.rentersLinks[0], href('/search')],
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
                links={areaIds.map((area) => [
                  areaNames[area][locale],
                  href(`/search?area=${area}`),
                  vacant[area] > 0 ? undefined : l.areas.soon,
                ])}
              />
              <FootCol
                title={l.footer.company}
                links={[
                  [l.footer.companyLinks[0], href('/about')],
                  [l.footer.companyLinks[1], href('/safety')],
                  [l.footer.companyLinks[2], href('/help')],
                  [l.footer.companyLinks[3], href('/signin')],
                ]}
              />
            </div>
          </div>
          <p className="foot-next">
            <span>{l.footer.nextLabel}</span>
            {l.footer.next}
          </p>
          <div className="foot-legal">
            <span>{l.footer.copyright}</span>
            <span>{l.footer.credits}</span>
          </div>
          <div className="wordmark" aria-hidden="true">
            bhara<i>ghor</i>
          </div>
        </div>
      </footer>

      <LandingMotion
        locale={locale}
        vacant={areaIds.map((area) => vacant[area])}
        text={{
          areaNames: areaIds.map((area) => areaNames[area][locale]),
          campusNames: l.areas.campuses.map((campus) => campus.short),
          free: l.areas.free,
          soon: l.areas.soon,
          minutes: l.areas.minutes,
          kinds: l.budget.kinds,
          captions: l.gallery.captions,
          look: l.gallery.cursor,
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
