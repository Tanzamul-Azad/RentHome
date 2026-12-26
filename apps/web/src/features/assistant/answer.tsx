import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { AssistantReply } from '@findspace/contracts';
import { fill, formatNumber } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { AlertButton } from '@/features/saved/alert-button';
import { alertQuery } from '@/features/search/search-sentence';
import { pageHref } from './pages';
import { PlaceRow } from './place-row';
import { queryOf, sentenceOf } from './say';
import type { AssistantText } from './text';

interface AnswerProps {
  words: string;
  reply: AssistantReply;
  listing: string | null;
  locale: Locale;
  text: AssistantText;
  now: Date;
  /** A link was followed: where the panel covers the page, it steps aside. */
  onLeave: () => void;
}

const action =
  'inline-flex min-h-11 items-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-[15px] font-medium text-navy hover:border-navy';

/** One answer: the words, then the homes, pages and alert that go with them. */
export function Answer({ words, reply, listing, locale, text, now, onLeave }: AnswerProps) {
  const { a, core } = text;
  const { search, places, pages, offerAlert } = reply;
  const more = search !== null && search.total > places.length;
  return (
    <div className="grid grid-cols-1 gap-3">
      <p className="text-[16px] leading-relaxed whitespace-pre-line">{words}</p>
      {places.length > 0 && (
        <ul className="grid grid-cols-1 gap-2">
          {places.map((place) => (
            <PlaceRow
              key={place.id}
              place={place}
              locale={locale}
              text={core}
              now={now}
              onOpen={onLeave}
            />
          ))}
        </ul>
      )}
      {(more || pages.length > 0) && (
        <div className="flex flex-wrap gap-2">
          {more && (
            <Link
              href={`/${locale}/search${search.params ? `?${search.params}` : ''}`}
              onClick={onLeave}
              className={action}
            >
              {fill(a.seeAll, { n: formatNumber(search.total, locale) })}
              <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </Link>
          )}
          {pages.map((page) => (
            <Link
              key={page}
              href={pageHref(locale, page, listing)}
              onClick={onLeave}
              className={action}
            >
              {a.pages[page]}
              <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </Link>
          ))}
        </div>
      )}
      {offerAlert && search && (
        <AlertButton
          query={alertQuery(queryOf(search.params))}
          sentence={sentenceOf(search.params, locale, text)}
          at={`/${locale}/search?${search.params}`}
          locale={locale}
          t={core.search.alert}
        />
      )}
    </div>
  );
}
