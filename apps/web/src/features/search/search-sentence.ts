import { areas, freeBy, type CommutePlace, type SearchQuery } from '@findspace/contracts';
import { audienceOf, searchQueryToParams } from '@findspace/contracts/search-params';
import { fill, formatTaka, listFormat } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import type { Dictionary } from '@/i18n/dictionary';

/** The strings the sentence needs, so a page in the browser can carry only these. */
export interface SentenceText {
  search: Pick<Dictionary['search'], 'alert' | 'near'>;
  listing: Pick<Dictionary['listing'], 'features' | 'places'>;
}

/** What an alert watches: the filters only, including unknown costs, without paging or order. */
export function alertQuery(query: SearchQuery): string {
  return searchQueryToParams({
    ...query,
    area: [...query.area].sort(),
    type: [...query.type].sort(),
    has: [...query.has].sort(),
    sort: 'fresh',
    shown: undefined,
  }).toString();
}

/** "Within 30 min of EWU". */
export const nearLabel = (place: CommutePlace, t: Dictionary): string =>
  fill(t.search.near.within, { place: t.listing.places[place] });

/** The search as a sentence: "Seats in Rampura, up to ৳7,000 a month, women only, with Wi-Fi". */
export function searchSentence(query: SearchQuery, locale: Locale, t: SentenceText): string {
  const a = t.search.alert;
  const audience = audienceOf(query);
  const listed = (names: string[]) => listFormat(locale).format(names);
  const head = fill(a.sentence, {
    things: query.type.length > 0 ? listed(query.type.map((type) => a.things[type])) : a.things.all,
    where:
      query.area.length > 0
        ? fill(a.inArea, { area: listed(query.area.map((area) => areas[area][locale])) })
        : a.anyArea,
  });
  const rest = [
    query.near ? fill(t.search.near.sentence, { place: t.listing.places[query.near] }) : null,
    query.max ? fill(a.upTo, { amount: formatTaka(query.max, locale) }) : null,
    audience ? a.audiences[audience] : null,
    query.by
      ? fill(a.by, {
          date: new Intl.DateTimeFormat(locale === 'bn' ? 'bn-BD' : 'en-GB', {
            dateStyle: 'medium',
            timeZone: 'Asia/Dhaka',
          }).format(new Date(freeBy(query.by))),
        })
      : null,
    query.has.length > 0
      ? fill(a.with, {
          features: listed(query.has.map((key) => t.listing.features[key])),
        })
      : null,
  ].filter((part): part is string => part !== null);
  return [head, ...rest].join(', ');
}
