import { samplePhoto } from '@/features/listing/sample-photo';
import Link from 'next/link';
import { connection } from 'next/server';
import { blocks, categories, costOf, SearchResult, type ListingCard } from '@renthome/contracts';
import { fill, formatAgo, formatNumber, formatShortDate } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import type { LandingDictionary } from '@/i18n/dictionary';
import { formatTotal } from '../listing/format-total';
import { usingSampleData } from '../search/data';
import { serverGet } from '@/lib/server-api';
import { DeckRail } from './deck-rail';

const types = ['all', 'flat', 'room', 'seat', 'mess'] as const;

/** The freshest places of each type and how many there are, as search shows them. */
async function freshestByType() {
  const found = await Promise.all(
    categories.map((type) => serverGet(`/v1/listings?type=${type}&limit=20`, SearchResult)),
  );
  const totals = Object.fromEntries(
    categories.map((type, index) => [type, found[index]!.total]),
  ) as Record<(typeof categories)[number], number>;
  const all: ListingCard[] = found
    .flatMap((result) => result.results)
    .sort((a, b) => Date.parse(b.confirmedAt) - Date.parse(a.confirmedAt));
  return { all, totals, total: found.reduce((sum, result) => sum + result.total, 0) };
}

export async function LandingDeck({ locale, t }: { locale: Locale; t: LandingDictionary }) {
  await connection();
  const now = new Date();
  const found = await freshestByType().catch(() => null);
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
        more: fill(deck.more, {
          n: formatNumber(type === 'all' ? total : totals[type], locale),
        }),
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
