import { areas, type SearchQuery } from '@renthome/contracts';
import { searchQueryToParams } from '@renthome/contracts/search-params';
import { fill, formatTaka, listFormat } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import type { Dictionary } from '@/i18n/dictionary';

/** What an alert watches: the filters only, without paging, order or the unknown-cost choice. */
export function alertQuery(query: SearchQuery): string {
  return searchQueryToParams({
    ...query,
    sort: 'fresh',
    shown: undefined,
    unknown: undefined,
  }).toString();
}

/** The search as a sentence: "Seats in Rampura, up to ৳7,000 a month, women only, with Wi-Fi". */
export function searchSentence(query: SearchQuery, locale: Locale, t: Dictionary): string {
  const a = t.search.alert;
  const head = fill(a.sentence, {
    things: a.things[query.type ?? 'all'],
    where: query.area ? fill(a.inArea, { area: areas[query.area][locale] }) : a.anyArea,
  });
  const rest = [
    query.max ? fill(a.upTo, { amount: formatTaka(query.max, locale) }) : null,
    query.women ? a.women : query.men ? t.search.menOnly : null,
    query.by
      ? fill(t.search.byDate, {
          date: new Intl.DateTimeFormat(locale === 'bn' ? 'bn-BD' : 'en-GB', {
            dateStyle: 'medium',
            timeZone: 'Asia/Dhaka',
          }).format(new Date(query.by)),
        })
      : null,
    query.has.length > 0
      ? fill(a.with, {
          features: listFormat(locale).format(query.has.map((key) => t.listing.features[key])),
        })
      : null,
  ].filter((part): part is string => part !== null);
  return [head, ...rest].join(', ');
}
