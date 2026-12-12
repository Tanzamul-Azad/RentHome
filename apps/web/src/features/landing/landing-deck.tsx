import { samplePhoto } from '@/features/listing/sample-photo';
import { connection } from 'next/server';
import { blocks, costOf } from '@renthome/contracts';
import { sampleListings } from '@renthome/contracts/fixtures';
import { fill, formatAgo, formatNumber, formatShortDate } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import type { LandingDictionary } from '@/i18n/dictionary';
import { formatTotal } from '../listing/format-total';
import { usingSampleData } from '../search/data';
import { DeckRail } from './deck-rail';

const types = ['all', 'flat', 'room', 'seat', 'mess'] as const;

export async function LandingDeck({ locale, t }: { locale: Locale; t: LandingDictionary }) {
  await connection();
  const now = new Date();
  const all = sampleListings(now).sort(
    (a, b) => Date.parse(b.confirmedAt) - Date.parse(a.confirmedAt),
  );
  const l = t.listing;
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
        more: fill(deck.more, { n: formatNumber(matches.length, locale) }),
        places: selected.map((item) => {
          const cost = costOf(item);
          const amount = (value: number) =>
            formatTotal(value, cost.monthlyIsPartial, locale, l.from);
          const values = {
            category: l.category[item.category],
            block: blocks[item.block].name[locale],
          };
          return {
            id: item.id,
            photo: samplePhoto(item.photoUrl),
            alt: fill(l.photoAlt, values),
            title: fill(l.categoryIn, values),
            fresh: now.getTime() - Date.parse(item.confirmedAt) < 86_400_000,
            confirmed: fill(l.confirmed, {
              ago: formatAgo(new Date(item.confirmedAt), now, locale),
            }),
            travel: fill(l.commute, {
              min: formatNumber(item.commute.minutes, locale),
              place: l.places[item.commute.to],
            }),
            check: item.checks[0]
              ? fill(l.checks[item.checks[0].kind], {
                  date: formatShortDate(new Date(item.checks[0].at), locale),
                })
              : '',
            monthly: amount(cost.monthly),
            period: cost.monthlyIsPartial ? l.perMonthOnly : l.perMonth,
            moveIn:
              cost.moveIn === null
                ? l.moveInUnknown
                : fill(l.moveIn, { amount: amount(cost.moveIn) }),
          };
        }),
      };
    })
    .filter((group) => group.places.length);
  if (!groups.length) return <p className="wrap">{t.search.empty.title}</p>;
  return (
    <DeckRail
      groups={groups}
      locale={locale}
      text={deck}
      unavailable={l.photoUnavailable}
      sample={usingSampleData ? t.search.sample : ''}
    />
  );
}
