'use client';

import Link from 'next/link';
import { useRef, useState, ViewTransition } from 'react';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import type { Locale } from '@renthome/i18n/locales';
import { ListingPhoto } from '../listing/listing-photo';

interface Group {
  type: string;
  label: string;
  href: string;
  more: string;
  places: {
    id: string;
    photo: string;
    alt: string;
    title: string;
    fresh: boolean;
    confirmed: string;
    travel: string;
    check: string;
    monthly: string;
    period: string;
    moveIn: string;
  }[];
}

interface Props {
  groups: Group[];
  locale: Locale;
  text: { previous: string; next: string; cursor: string };
  unavailable: string;
  sample: string;
}

export function DeckRail({ groups, locale, text, unavailable, sample }: Props) {
  const [index, setIndex] = useState(0);
  const rail = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const group = groups[index] ?? groups[0];
  if (!group) return null;

  function move(direction: number) {
    const el = rail.current;
    const first = el?.children[0];
    const second = el?.children[1];
    if (!el || !first || !second) return;
    el.scrollBy({
      left: direction * (second.getBoundingClientRect().left - first.getBoundingClientRect().left),
    });
  }

  return (
    <div className="wrap catalogue">
      <div className="catalogue-tools">
        <div className="catalogue-types">
          {groups.map((item, i) => (
            <a
              key={item.type}
              href={item.href}
              aria-current={item.type === group.type ? 'true' : undefined}
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                setIndex(i);
                rail.current?.scrollTo({ left: 0, behavior: 'instant' });
                setEdges({ start: true, end: false });
              }}
            >
              {item.label}
            </a>
          ))}
        </div>
        <div className="deck-more">
          {group.places.length > 3 && (
            <>
              <button
                type="button"
                aria-label={text.previous}
                disabled={edges.start}
                onClick={() => move(-1)}
              >
                <ChevronLeft aria-hidden="true" size={19} />
              </button>
              <button
                type="button"
                aria-label={text.next}
                disabled={edges.end}
                onClick={() => move(1)}
              >
                <ChevronRight aria-hidden="true" size={19} />
              </button>
            </>
          )}
          <Link href={group.href} aria-live="polite">
            {group.more}
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </div>
      <div
        className="deck"
        id="deckEl"
        ref={rail}
        onScroll={({ currentTarget: el }) => {
          const start = el.scrollLeft < 2;
          const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
          if (start !== edges.start || end !== edges.end) setEdges({ start, end });
        }}
      >
        {group.places.map((place, slot) => (
          // The landing motion places the cards (inline transform) before this streamed row hydrates.
          <article className="card" key={slot} data-cursor={text.cursor} suppressHydrationWarning>
            <ViewTransition name={`photo-${place.id}`} share="morph" default="none">
              <div className="ph">
                <ListingPhoto
                  src={place.photo}
                  alt={place.alt}
                  sizes="(max-width: 600px) 72vw, 300px"
                  quality={60}
                  unavailable={unavailable}
                />
              </div>
            </ViewTransition>
            <span className="fresh" data-recent={place.fresh}>
              <span className="dot" />
              {place.confirmed}
            </span>
            <div className="body">
              <p className="price num">
                {place.monthly} <small>{place.period}</small>
              </p>
              <h3>
                <Link
                  className="stretch"
                  href={`/${locale}/listing/${place.id}`}
                  transitionTypes={['nav-forward']}
                >
                  {place.title}
                </Link>
              </h3>
              <p className="meta">{place.travel}</p>
              <p className="meta num">{place.moveIn}</p>
              {place.check && (
                <p className="proof">
                  <span className="ev">{place.check}</span>
                </p>
              )}
            </div>
          </article>
        ))}
      </div>
      {sample && <p className="meta catalogue-sample">{sample}</p>}
    </div>
  );
}
