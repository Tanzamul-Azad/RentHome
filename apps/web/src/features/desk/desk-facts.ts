import { features, type Signal, type StaffPlace } from '@findspace/contracts';
import {
  fill,
  formatClock,
  formatNumber,
  formatShortDate,
  formatTaka,
  listFormat,
} from '@findspace/i18n/format';
import { comfortOptions, ruleOptions, suitOptions } from '@/features/list/draft';
import type { DeskProps } from './desk-props';

/** A signal in words: what to look at, never a verdict. */
export function signalText(signal: Signal, { d, locale }: DeskProps): string {
  const taka = (value: number | null) => (value === null ? '' : formatTaka(value, locale));
  return fill(d.signals[signal.kind], {
    list: listFormat(locale).format(signal.listings),
    count: formatNumber(signal.count ?? 0, locale),
    low: taka(signal.low),
    high: taka(signal.high),
  });
}

/** What the owner entered, as [question, answer] rows. A blank answer says so. */
export function placeFacts(place: StaffPlace, data: DeskProps): [string, string][] {
  const { d, facts, locale } = data;
  const { unknown } = data.unitText;
  const n = (value: number | null) => (value === null ? unknown : formatNumber(value, locale));
  const ticked = (known: readonly string[]) =>
    listFormat(locale).format(
      [...place.features, ...place.options]
        .filter((id) => known.includes(id))
        .map((id) => data.options[id] ?? id),
    ) || unknown;
  return [
    [
      d.floor,
      place.floor === null || place.floors === null
        ? unknown
        : fill(facts.floor, { floor: n(place.floor), floors: n(place.floors) }),
    ],
    [
      d.bathroom,
      place.bathroom === null
        ? unknown
        : place.bathroom === 'attached'
          ? facts.bathAttached
          : facts.bathShared,
    ],
    [
      d.gender,
      place.gender === null
        ? unknown
        : place.gender === 'any'
          ? d.anyone
          : data.gender[place.gender],
    ],
    [
      d.free,
      place.availableFrom ? formatShortDate(new Date(place.availableFrom), locale) : unknown,
    ],
    [data.costText.advance, n(place.advanceMonths)],
    [d.share, n(place.roomShare)],
    [
      d.size,
      place.sizeSqft === null
        ? unknown
        : fill(d.sizeValue, { n: formatNumber(place.sizeSqft, locale) }),
    ],
    [d.minStay, n(place.minStayMonths)],
    [d.gate, place.gateClosesAt ? formatClock(place.gateClosesAt, locale) : d.noGate],
    [d.suits, ticked(suitOptions)],
    [d.extras, ticked([...features, ...comfortOptions])],
    [d.rules, ticked(ruleOptions)],
  ];
}
