'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CalendarCheck } from 'lucide-react';
import { fill, formatNumber } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import type { LandingDictionary } from '@/i18n/dictionary';
import { TwoTone } from './two-tone';

export interface VoiceCard {
  id: string;
  name: string;
  initial: string;
  role: string;
  quote: string;
  place: string;
  moved: string;
  photo: string;
}

interface Props {
  t: LandingDictionary['landing']['voices'];
  locale: Locale;
  voices: VoiceCard[];
  sample: boolean;
}

/** Quotes beside the place each person moved into, on a midnight studio panel; swipe or step. */
export function LandingVoices({ t, locale, voices, sample }: Props) {
  const track = useRef<HTMLUListElement>(null);
  const [current, setCurrent] = useState(0);
  const total = voices.length;

  function go(index: number) {
    const list = track.current;
    const card = list?.children[Math.max(0, Math.min(total - 1, index))];
    if (!list || !(card instanceof HTMLElement)) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    list.scrollTo({ left: card.offsetLeft - list.offsetLeft, behavior: still ? 'auto' : 'smooth' });
  }
  function onScroll() {
    const list = track.current;
    const first = list?.firstElementChild;
    if (!list || !(first instanceof HTMLElement)) return;
    const step = first.offsetWidth + parseFloat(getComputedStyle(list).columnGap || '0');
    setCurrent(Math.min(total - 1, Math.round(list.scrollLeft / step)));
  }

  return (
    <section
      className="section voices-sec"
      id="voices"
      data-tint="white"
      aria-labelledby="voices-heading"
    >
      <div className="wrap">
        <div className="voices" data-fade>
          <header className="voices-head">
            <div>
              <p className="voices-label">{t.label}</p>
              <h2 className="h2" id="voices-heading">
                <TwoTone text={t.title} />
              </h2>
            </div>
            <p className="voices-lede">{t.lede}</p>
          </header>
          {sample && <p className="voices-sample">{t.sample}</p>}
          <ul
            ref={track}
            className="voices-track"
            aria-label={t.stories}
            tabIndex={0}
            onScroll={onScroll}
          >
            {voices.map((voice, i) => (
              <li
                key={voice.id}
                className="voice"
                data-active={i === current}
                aria-label={fill(t.of, {
                  n: formatNumber(i + 1, locale),
                  total: formatNumber(total, locale),
                })}
              >
                <figure>
                  <div className="voice-photo">
                    <Image src={voice.photo} alt="" fill sizes="(max-width: 860px) 88vw, 360px" />
                    <span className="voice-place">{voice.place}</span>
                  </div>
                  <blockquote>
                    <p>{voice.quote}</p>
                  </blockquote>
                  <figcaption>
                    <span className="voice-avatar" aria-hidden="true">
                      {voice.initial}
                    </span>
                    <span className="voice-who">
                      <b>{voice.name}</b>
                      <span>{voice.role}</span>
                    </span>
                    <span className="voice-moved">
                      <CalendarCheck aria-hidden="true" size={16} strokeWidth={1.75} />
                      {voice.moved}
                    </span>
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
          {total > 1 && (
            <div className="voices-nav">
              <div className="voices-dots" aria-hidden="true">
                {voices.map((voice, i) => (
                  <i key={voice.id} data-on={i === current} />
                ))}
              </div>
              <p className="voices-count" aria-live="polite">
                {fill(t.of, {
                  n: formatNumber(current + 1, locale),
                  total: formatNumber(total, locale),
                })}
              </p>
              <button
                type="button"
                aria-label={t.prev}
                disabled={current === 0}
                onClick={() => go(current - 1)}
              >
                <ArrowLeft aria-hidden="true" size={20} strokeWidth={1.75} />
              </button>
              <button
                type="button"
                aria-label={t.next}
                disabled={current === total - 1}
                onClick={() => go(current + 1)}
              >
                <ArrowRight aria-hidden="true" size={20} strokeWidth={1.75} />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
