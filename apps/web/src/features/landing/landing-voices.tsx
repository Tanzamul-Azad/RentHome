import 'server-only';
import type { CSSProperties } from 'react';
import Link from 'next/link';
import { connection } from 'next/server';
import { PenLine } from 'lucide-react';
import { areas, Stories, type Story } from '@findspace/contracts';
import { fill } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import type { LandingDictionary } from '@/i18n/dictionary';
import { serverGet } from '@/lib/server-api';
import './landing-voices.css';

type VoicesText = LandingDictionary['landing']['voices'];

/** Null when the API is down: then nothing is said about whether anyone wrote. */
async function stories(): Promise<Story[] | null> {
  await connection();
  try {
    return (await serverGet('/v1/stories', Stories)).stories;
  } catch {
    return null;
  }
}

/**
 * How did it go for others? One story at a time, as its writer wrote it, on the page's one maroon
 * ground. The names under it are plain radio buttons, so it works by keyboard and without scripts.
 * Before anyone has written, only the invitation shows. Streamed in, so it carries no reveal
 * attributes.
 */
export async function LandingVoices({ locale, t }: { locale: Locale; t: LandingDictionary }) {
  const v = t.landing.voices;
  // The visitor's own language first; within it, the newest
  const told = (await stories())
    ?.sort((a, b) => Number(b.language === locale) - Number(a.language === locale))
    .slice(0, 4);
  if (!told) return null;
  return (
    <section className="voices" id="voices" data-tint="white" aria-labelledby="voices-title">
      <div className="wrap">
        <div className="voices-head">
          <h2 id="voices-title">
            {!told.length ? v.empty : told.some((story) => story.sample) ? v.titlePreview : v.title}
          </h2>
        </div>
        <div className="voices-stage">
          {told.length > 0 && (
            <div
              className="voices-told"
              role="radiogroup"
              aria-labelledby="voices-title"
              style={{ '--told': told.length } as CSSProperties}
            >
              {told.map((story, i) => (
                <Voice key={story.id} story={story} first={i === 0} locale={locale} t={v} />
              ))}
            </div>
          )}
          <div className="voices-yours">
            <h3>{v.yours}</h3>
            <p>{v.how}</p>
            <Link className="btn" href={`/${locale}/me#story`}>
              <PenLine aria-hidden="true" size={18} />
              {v.write}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/** The button, its label and the story it opens, side by side: the styles pair them by order. */
function Voice({
  story,
  first,
  locale,
  t,
}: {
  story: Story;
  first: boolean;
  locale: Locale;
  t: VoicesText;
}) {
  const id = `voice-${story.id}`;
  return (
    <>
      <input
        type="radio"
        name="voice"
        id={id}
        className="sr-only"
        defaultChecked={first}
        aria-describedby={`${id}-text`}
      />
      <label htmlFor={id}>
        <b>{story.firstName[locale]}</b>
        {story.area
          ? fill(t[`${story.role}In`], { area: areas[story.area][locale] })
          : t[story.role]}
      </label>
      <blockquote id={`${id}-text`} lang={story.language}>
        {story.text}
      </blockquote>
    </>
  );
}
