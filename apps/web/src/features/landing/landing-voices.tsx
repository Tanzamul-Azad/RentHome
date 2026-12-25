import 'server-only';
import Link from 'next/link';
import { connection } from 'next/server';
import { PenLine } from 'lucide-react';
import { areas, Stories, type Story } from '@renthome/contracts';
import { fill } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import type { LandingDictionary } from '@/i18n/dictionary';
import { serverGet } from '@/lib/server-api';
import { TwoTone } from './two-tone';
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
 * How did it go for others? What people wrote, as they wrote it, one of them large, and the way to
 * write your own. Before anyone has, only the invitation shows. Streamed in, so it carries no reveal
 * attributes.
 */
export async function LandingVoices({ locale, t }: { locale: Locale; t: LandingDictionary }) {
  const v = t.landing.voices;
  const told = await stories();
  if (!told) return null;
  return (
    <section className="section voices" id="voices" data-tint="mint" aria-labelledby="voices-title">
      <div className="wrap">
        <div className="voices-head">
          <h2 className="h2" id="voices-title">
            <TwoTone text={told.length ? v.title : v.empty} />
          </h2>
          {told.some((story) => story.sample) && <p className="voices-sample">{v.sample}</p>}
        </div>
        <div className="voices-wall" data-told={told.length}>
          {told.length > 0 && (
            // On phones the stories are a row to swipe, which a keyboard has to be able to reach
            <div
              className="voices-row"
              role="group"
              aria-labelledby="voices-title"
              tabIndex={told.length > 1 ? 0 : undefined}
            >
              {told.map((story) => (
                <Voice key={story.id} story={story} locale={locale} t={v} />
              ))}
            </div>
          )}
          <div className="voice voice--yours">
            <h3>{v.yours}</h3>
            <p>{v.how}</p>
            <Link className="btn btn--primary" href={`/${locale}/me#story`}>
              <PenLine aria-hidden="true" size={18} />
              {v.write}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function Voice({ story, locale, t }: { story: Story; locale: Locale; t: VoicesText }) {
  const name = story.firstName[locale];
  return (
    <figure className="voice">
      <blockquote lang={story.language}>{story.text}</blockquote>
      <figcaption>
        <span className="voice-initial" aria-hidden="true">
          {[...new Intl.Segmenter(locale).segment(name)][0]?.segment}
        </span>
        <span>
          <b>{name}</b>
          {story.area
            ? fill(t[`${story.role}In`], { area: areas[story.area][locale] })
            : t[story.role]}
        </span>
      </figcaption>
    </figure>
  );
}
