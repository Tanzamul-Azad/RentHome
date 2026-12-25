import { blocks, costOf, type ListingDetail } from '@renthome/contracts';
import { fill, formatDay, formatTaka } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import { Wordmark } from '@/components/wordmark';
import { isSample } from '@/features/search/data';
import { dictionaryFor, type Dictionary } from '@/i18n/dictionary';
import { qrMatrix, qrPath } from '@/lib/qr';
import { siteUrl } from '@/lib/site-url';
import './board.css';

const day = (date: Date) =>
  new Intl.DateTimeFormat('en-CA', { dateStyle: 'short', timeZone: 'Asia/Dhaka' }).format(date);

/** The facts a passer-by needs, in one language. Block level only, as everywhere public. */
function facts(listing: ListingDetail, locale: Locale, t: Dictionary, today: string) {
  const cost = costOf(listing);
  const amount = formatTaka(cost.monthly, locale);
  return {
    kind: t.listing.category[listing.category],
    audience: listing.gender === 'any' ? null : t.listing.gender[listing.gender],
    area: blocks[listing.block].name[locale],
    amount: cost.monthlyIsPartial ? fill(t.listing.from, { amount }) : amount,
    per: cost.monthlyIsPartial ? t.listing.perMonthOnly : t.listing.perMonth,
    free:
      listing.availableFrom <= today
        ? t.board.now
        : fill(t.board.from, { date: formatDay(listing.availableFrom, locale) }),
  };
}

/**
 * An A4 To-Let board for the gate, in Bangla and English for whoever walks past. Its code opens the
 * place's page, where the price and "still vacant" are always today's.
 */
export async function Board({ listing, now }: { listing: ListingDetail; now: Date }) {
  const [bn, en] = await Promise.all([dictionaryFor('bn'), dictionaryFor('en')]);
  const today = day(now);
  const b = facts(listing, 'bn', bn, today);
  const e = facts(listing, 'en', en, today);
  const matrix = qrMatrix(`${siteUrl()}/bn/listing/${listing.id}`);
  const list = (parts: (string | null)[]) => parts.filter(Boolean).join(' · ');
  return (
    <article className="board" lang="bn">
      <header className="board-head">
        <p className="board-title">{bn.board.toLet}</p>
        <p className="board-title-en" lang="en">
          {en.board.toLet}
        </p>
      </header>
      <div className="board-body">
        <p className="board-kind">{list([b.kind, b.audience])}</p>
        <div>
          <p className="board-price">{b.amount}</p>
          <p className="board-per">{b.per}</p>
        </div>
        <p className="board-free">{list([b.free, b.area])}</p>
        <p className="board-en" lang="en">
          {list([e.kind, e.audience])}, {e.amount} {e.per}
          <br />
          {list([e.free, e.area])}
        </p>
        <p className="board-phone">
          {bn.board.phone} <span lang="en">/ {en.board.phone}</span>
        </p>
      </div>
      <footer className="board-foot">
        <svg
          viewBox={`-4 -4 ${matrix.length + 8} ${matrix.length + 8}`}
          className="board-code"
          role="img"
          aria-label={bn.board.code}
          shapeRendering="crispEdges"
        >
          <path d={qrPath(matrix)} fill="currentColor" />
        </svg>
        <div>
          <p className="board-scan">{bn.board.scan}</p>
          <p className="board-en" lang="en">
            {en.board.scan}
          </p>
          <p className="board-name" lang="en">
            <Wordmark />
          </p>
        </div>
        <p className="board-note">
          {fill(bn.board.printed, { date: formatDay(today, 'bn') })}
          {isSample(listing.id) && ` ${bn.detail.sample}`}
        </p>
      </footer>
    </article>
  );
}
