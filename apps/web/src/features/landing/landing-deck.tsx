import Link from 'next/link';
import { fill, formatNumber } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import type { LandingDictionary } from '@/i18n/dictionary';
import { isSample } from '../search/data';
import { DeckRail } from './deck-rail';
import { freshPlaces } from '../listing/example-place';
import { toPlace } from './landing-places';

const types = ['all', 'flat', 'room', 'seat', 'mess'] as const;

export async function LandingDeck({ locale, t }: { locale: Locale; t: LandingDictionary }) {
  const found = await freshPlaces();
  const now = new Date();
  if (!found) {
    return (
      <p className="wrap deck-down" role="status">
        {t.landing.deck.down}{' '}
        <Link className="link" href={`/${locale}/search`}>
          {t.landing.deck.downLink}
        </Link>
      </p>
    );
  }
  const { all, totals, total } = found;
  const deck = t.landing.deck;
  const groups = types
    .map((type) => {
      const matches = type === 'all' ? all : all.filter((item) => item.category === type);
      // Give each category a turn in the mixed row and avoid duplicate stock covers.
      const selected: typeof all = [];
      const take = (item: (typeof all)[number]) => {
        if (selected.length < 5 && !selected.some((prev) => prev.photoUrl === item.photoUrl))
          selected.push(item);
      };
      if (type === 'all') {
        for (const category of types.slice(1)) {
          const item = matches.find(
            (entry) =>
              entry.category === category &&
              !selected.some((prev) => prev.photoUrl === entry.photoUrl),
          );
          if (item) take(item);
        }
      }
      matches.forEach(take);
      return {
        type,
        label: t.search.type[type],
        href: `/${locale}/search${type === 'all' ? '' : `?type=${type}`}`,
        more: fill(deck.more, {
          n: formatNumber(type === 'all' ? total : totals[type], locale),
        }),
        places: selected.map((item) => toPlace(item, locale, t, now)),
      };
    })
    .filter((group) => group.places.length);
  if (!groups.length) return <p className="wrap">{t.search.empty.title}</p>;
  return (
    <DeckRail
      groups={groups}
      locale={locale}
      text={deck}
      unavailable={t.listing.photoUnavailable}
      sample={all.some((item) => isSample(item.id)) ? t.search.sample : ''}
    />
  );
}
