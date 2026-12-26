import {
  areas,
  costOf,
  parseSearchQuery,
  type AssistantReply,
  type ListingCard,
} from '@findspace/contracts';
import { fill, formatAgo, formatNumber, formatTaka } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { searchSentence } from '@/features/search/search-sentence';
import type { AssistantText } from './text';

/** More words than this without a filter is ordinary talk, not something left out of the search. */
const UNUSED_WORTH_SAYING = 2;

export const queryOf = (params: string) =>
  parseSearchQuery(Object.fromEntries(new URLSearchParams(params)));

export const sentenceOf = (params: string, locale: Locale, { core }: AssistantText) =>
  searchSentence(queryOf(params), locale, core);

/** An answer in words: the model's own, or ours for what the rules found. */
export function say(reply: AssistantReply, locale: Locale, text: AssistantText, now: Date): string {
  if (reply.text) return reply.text;
  const { a } = text;
  const place = reply.places[0];
  if (reply.guide) return guideText(reply.guide, locale, a);
  if (reply.topic === 'alerts' && reply.search) {
    return fill(a.watch.offer, { search: sentenceOf(reply.search.params, locale, text) });
  }
  if (reply.topic) {
    return (place && aboutPlace(reply.topic, place, locale, a, now)) ?? a.topics[reply.topic];
  }
  if (!reply.search) return a.topics.unclear;

  const { params, total, unused } = reply.search;
  const n = formatNumber(total, locale);
  const search = sentenceOf(params, locale, text);
  const f = a.found;
  const found =
    params === ''
      ? fill(f.all, { n })
      : total === 0
        ? fill(f.none, { search })
        : total === 1
          ? fill(f.one, { search })
          : fill(f.many, { n, search });
  return unused.length > 0 && unused.length <= UNUSED_WORTH_SAYING
    ? `${found} ${fill(f.unused, { words: unused.join(', ') })}`
    : found;
}

function guideText(
  guide: NonNullable<AssistantReply['guide']>,
  locale: Locale,
  a: AssistantText['a'],
): string {
  const values = {
    things: a.guide.things[guide.type],
    low: formatTaka(guide.low, locale),
    middle: formatTaka(guide.middle, locale),
    high: formatTaka(guide.high, locale),
    n: formatNumber(guide.count, locale),
  };
  return guide.area
    ? fill(a.guide.area, { ...values, area: areas[guide.area][locale] })
    : fill(a.guide.all, values);
}

/** The answer about the home itself, where its card holds one. */
function aboutPlace(
  topic: NonNullable<AssistantReply['topic']>,
  place: ListingCard,
  locale: Locale,
  a: AssistantText['a'],
  now: Date,
): string | undefined {
  const cost = costOf(place);
  if (topic === 'advance') {
    if (cost.moveIn === null || place.advanceMonths === null) return a.here.advanceUnknown;
    return fill(place.advanceMonths === 1 ? a.here.advanceOne : a.here.advance, {
      n: formatNumber(place.advanceMonths, locale),
      amount: formatTaka(cost.moveIn, locale),
    });
  }
  if (topic === 'fresh') {
    return fill(a.here.fresh, { ago: formatAgo(new Date(place.confirmedAt), now, locale) });
  }
  if (topic === 'total') {
    return fill(cost.monthlyIsPartial ? a.here.totalPartial : a.here.total, {
      amount: formatTaka(cost.monthly, locale),
    });
  }
  return undefined;
}
