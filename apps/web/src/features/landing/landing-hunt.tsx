import { Suspense, type CSSProperties, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { fill, formatNumber } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import type { LandingDictionary } from '@/i18n/dictionary';
import { freshPlaces } from './landing-places';
import './landing-hunt.css';

type HuntText = LandingDictionary['landing']['hunt'];
const shots = ['walk', 'call', 'scroll'] as const;
type ShotName = (typeof shots)[number];

/** One picture, printed in two colours. "front" is the person alone, cut from the same print. */
function Shot({ name, front = false }: { name: ShotName; front?: boolean }) {
  const file = (shape: string) => `/landing/hunt/${name}-${shape}${front ? '-front' : ''}.webp`;
  return (
    <picture>
      <source media="(max-aspect-ratio: 1/1)" srcSet={file('tall')} />
      <img
        className={`hunt-shot hunt-shot-${name}`}
        src={file('wide')}
        alt=""
        loading="lazy"
        decoding="async"
      />
    </picture>
  );
}

function Paper({ text, children }: { text: HuntText['paper']; children?: ReactNode }) {
  return (
    <span className="hunt-paper">
      <b>{text.title}</b>
      <span>{text.line}</span>
      {children}
    </span>
  );
}

/** A scene, back to front: the street, the word, the person, the paper on top, the line. */
function Scene({
  name,
  text,
  children,
}: {
  name: ShotName;
  text: HuntText[ShotName];
  children: ReactNode;
}) {
  return (
    <div className={`hunt-scene hunt-${name}`}>
      <Shot name={name} />
      <b className="hunt-word" aria-hidden="true">
        {text.word}
      </b>
      <Shot name={name} front />
      <div className="hunt-props" aria-hidden="true">
        {children}
      </div>
      <p className="hunt-line">{text.line}</p>
    </div>
  );
}

const papers = (count: number, text: HuntText['paper']) =>
  Array.from({ length: count }, (_, i) => <Paper key={i} text={text} />);

/**
 * Why does this exist? Told as a poster campaign: the hunt everybody knows, printed in two colours,
 * a word at a time, until the scattered To-Lets fly together into one phone and the colour comes
 * back. The scroll plays it through CSS alone; without support, or with reduced motion, the
 * posters stand side by side.
 */
export function LandingHunt({ locale, t }: { locale: Locale; t: LandingDictionary }) {
  const l = t.landing.hunt;
  return (
    <section className="hunt" id="hunt" data-tint="white" aria-labelledby="hunt-title">
      <h2 className="sr-only" id="hunt-title">
        {[l.walk, l.call, l.scroll, l.again, l.once].map(({ word }) => word).join(' ')}
      </h2>
      <div className="hunt-stage">
        <Scene name="walk" text={l.walk}>
          {papers(3, l.paper)}
        </Scene>
        <Scene name="call" text={l.call}>
          <Paper text={l.paper}>
            <em className="hunt-stamp">{l.stamp}</em>
          </Paper>
        </Scene>
        <Scene name="scroll" text={l.scroll}>
          {l.replies.map((reply, i) => (
            <span key={reply} className="hunt-reply" style={{ '--i': i } as CSSProperties}>
              {reply}
            </span>
          ))}
        </Scene>
        <div className="hunt-scene hunt-again">
          <div className="hunt-strips">
            {shots.map((name) => (
              <span key={name}>
                <Shot name={name} />
              </span>
            ))}
          </div>
          <b className="hunt-word" aria-hidden="true">
            {l.again.word}
          </b>
          <div className="hunt-strips">
            {shots.map((name) => (
              <span key={name}>
                <Shot name={name} front />
              </span>
            ))}
          </div>
          <p className="hunt-line">{l.again.line}</p>
        </div>
        <div className="hunt-scene hunt-once">
          <div className="hunt-photo">
            {/* eslint-disable-next-line @next/next/no-img-element -- sized with the scene */}
            <img src="/landing/hunt/once.webp" alt="" loading="lazy" decoding="async" />
            {/* eslint-disable-next-line @next/next/no-img-element -- lies on the phone in the photo */}
            <img
              className="hunt-app"
              src={`/landing/hunt/app-${locale}.webp`}
              alt=""
              loading="lazy"
              decoding="async"
            />
            <div className="hunt-props" aria-hidden="true">
              {papers(6, l.paper)}
            </div>
          </div>
          <div className="hunt-end">
            <b className="hunt-word" aria-hidden="true">
              {l.once.word}
            </b>
            <p>{l.once.line}</p>
            <Suspense fallback={<span className="hunt-wait" />}>
              <VacantNow locale={locale} text={l.vacant} />
            </Suspense>
            <small>{l.note}</small>
          </div>
        </div>
      </div>
    </section>
  );
}

/** The way in, with the live count; without the API it still leads to the search. */
async function VacantNow({ locale, text }: { locale: Locale; text: HuntText['vacant'] }) {
  const places = await freshPlaces();
  return (
    <Link className="btn" href={`/${locale}/search`}>
      {places?.total ? fill(text.count, { n: formatNumber(places.total, locale) }) : text.plain}
      <ArrowRight className="arrow" aria-hidden="true" />
    </Link>
  );
}
