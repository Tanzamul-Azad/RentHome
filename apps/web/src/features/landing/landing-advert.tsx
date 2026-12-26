import { Suspense, type CSSProperties } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';
import { areaIds } from '@findspace/contracts';
import { fill, formatNumber } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { Wordmark } from '@/components/wordmark';
import type { LandingDictionary } from '@/i18n/dictionary';
import { freshPlaces } from '../listing/example-place';
import './landing-advert.css';

type AdvertText = LandingDictionary['landing']['advert'];

/** One printed frame per word of the hunt, in the order the words are written. */
const frames = ['walk', 'call', 'scroll', 'repeat'] as const;

/**
 * The closing advert: the problem on one screen, then the answer on the next. Four navy prints show
 * how people hunt for a room, each word standing behind the man who does it. They hold still while a
 * card slides up over them: the same man in his new room, in full colour, and the three steps that
 * got him there. The prints come alive once as they scroll into view (see landing-motion); without
 * scripts or motion everything stands finished.
 */
export function LandingAdvert({ locale, t }: { locale: Locale; t: LandingDictionary }) {
  const l = t.landing.advert;
  return (
    <section className="advert" id="advert" data-tint="white" aria-labelledby="advert-title">
      <div className="advert-sheet" aria-hidden="true">
        {frames.map((name, i) => (
          <div
            key={name}
            className={`advert-print advert-${name}`}
            style={{ '--i': i } as CSSProperties}
          >
            <Print src={name} />
            <p className="advert-word">{l.hunt[i]}</p>
            <Print src={`${name}-man`} />
            {name === 'call' && (
              <p className="advert-note">
                <b>{l.toLet}</b>
                <span className="advert-stamp">{l.rented}</span>
              </p>
            )}
            {name === 'scroll' && (
              <ul className="advert-replies">
                {l.replies.map((reply) => (
                  <li key={reply}>{reply}</li>
                ))}
              </ul>
            )}
            {name === 'repeat' && (
              <>
                <ArrowRight className="advert-turn" strokeWidth={3} />
                <ArrowRight className="advert-turn" strokeWidth={3} />
              </>
            )}
          </div>
        ))}
      </div>
      <div className="advert-card">
        <div className="advert-room" aria-hidden="true">
          <Image
            src={`/landing/advert/once-${locale}.webp`}
            alt=""
            width={1920}
            height={1038}
            unoptimized
          />
          <Papers word={l.toLet} />
        </div>
        <div className="wrap">
          <div className="advert-say">
            <p className="advert-brand">
              <Wordmark name={t.common.brand} />
            </p>
            <h2 id="advert-title">
              <span className="sr-only">{l.hunt.join(' ')} </span>
              {l.answer}
            </h2>
            <div className="advert-acts">
              <Suspense fallback={<Vacant locale={locale} label={l.plain} />}>
                <VacantNow locale={locale} text={l} />
              </Suspense>
              <Link className="btn btn--ghost" href={`/${locale}/list`}>
                {l.list}
              </Link>
            </div>
          </div>
        </div>
        <ol className="advert-steps">
          {l.steps.map(({ title, body }, i) => (
            <li key={title}>
              <span aria-hidden="true">{formatNumber(i + 1, locale)}</span>
              <h3>{title}</h3>
              <p>{fill(body, { n: formatNumber(areaIds.length, locale) })}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Vacant({ locale, label }: { locale: Locale; label: string }) {
  return (
    <Link className="btn btn--primary" href={`/${locale}/search`}>
      <Search aria-hidden="true" size={18} />
      {label}
      <ArrowRight className="arrow" aria-hidden="true" />
    </Link>
  );
}

/** The way in, with the live count; without the API it still leads to the search. */
async function VacantNow({ locale, text }: { locale: Locale; text: AdvertText }) {
  const places = await freshPlaces();
  const label = places?.total
    ? fill(text.count, { n: formatNumber(places.total, locale) })
    : text.plain;
  return <Vacant locale={locale} label={label} />;
}

/** Three paper notices off the wall, flying into the phone. Drawn over the room picture, in its size. */
const papers = [
  { x: 1490, y: 200, turn: -9, line: 'M1484 284 Q1440 340 1400 398' },
  { x: 1690, y: 250, turn: 8, line: 'M1622 292 Q1510 350 1424 412' },
  { x: 1800, y: 440, turn: -5, line: 'M1728 452 Q1590 440 1450 470' },
];

function Papers({ word }: { word: string }) {
  return (
    <svg viewBox="0 0 1920 1038">
      {papers.map(({ x, y, turn, line }) => (
        <g key={x} className="advert-paper">
          <path className="trail" d={line} />
          <g transform={`translate(${x} ${y}) rotate(${turn})`}>
            <path className="sheet" d="M-68 -84 L66 -87 L70 82 L20 86 L-30 82 L-70 85 Z" />
            <text y={-32}>{word}</text>
            <path className="lines" d="M-48 0 H48 M-48 24 H48 M-48 48 H20" />
          </g>
        </g>
      ))}
    </svg>
  );
}

/** The street, or the man in front of it: two pictures of one size, so they always line up. */
function Print({ src }: { src: string }) {
  return <Image src={`/landing/advert/${src}.webp`} alt="" width={1400} height={788} unoptimized />;
}
