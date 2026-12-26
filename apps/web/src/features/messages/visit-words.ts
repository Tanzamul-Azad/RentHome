import type { Message } from '@findspace/contracts';
import { fill, formatDhakaTime, formatShortDate, formatWeekday } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import type { Dictionary } from '@/i18n/dictionary';

type Words = Pick<Dictionary['messages'], 'visit' | 'you'>;

/** "Sat 27 Dec, 5:00 pm" / "শনি ২৭ ডিসে, বিকাল ৫:০০". */
export const visitTime = (at: Date, locale: Locale) =>
  `${formatWeekday(at, locale)} ${formatShortDate(at, locale)}, ${formatDhakaTime(at, locale)}`;

/** What a visit message says in words: a time suggested, or the answer to one. */
export function visitLine(
  { mine, visit }: Pick<Message, 'mine'> & { visit: NonNullable<Message['visit']> },
  words: Words['visit'],
  locale: Locale,
): string {
  const lines = mine ? words.mine : words.theirs;
  const kind = visit.answer && visit.state !== 'changed' ? visit.state : 'asked';
  return fill(lines[kind], { when: visitTime(new Date(visit.at), locale) });
}

/** A message on one line, for lists of conversations. */
export function lastLine({ text, mine, visit }: Message, t: Words, locale: Locale): string {
  if (visit) return visitLine({ mine, visit }, t.visit, locale);
  return mine ? fill(t.you, { text }) : text;
}
