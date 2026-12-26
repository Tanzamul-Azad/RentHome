import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Conversation, ListerPlace } from '@findspace/contracts';
import { ArrowUpRight, Check, Printer } from 'lucide-react';
import { fill, listFormat } from '@findspace/i18n/format';
import { cn } from '@findspace/ui/cn';
import type { PlaceState } from './place-state';
import { Cover, type Unit } from './shared';
import { ListingFee } from './listing-fee';
import { VacancyDays } from './vacancy-days';
import { lastLine } from '@/features/messages/visit-words';
import type { WorkspaceProps } from './workspace-page';

// One meaning per colour (docs/design/pages/workspaces.md): green is showing to renters, maroon
// needs the owner now, navy is in progress, grey is set aside.
const chip: Record<PlaceState, string> = {
  live: 'bg-tint-mint text-fresh-ink',
  hidden: 'bg-sun-soft text-accent',
  sentBack: 'bg-sun-soft text-accent',
  draft: 'bg-surface text-ink',
  review: 'bg-surface text-navy',
  rented: 'bg-surface text-muted',
};

/** One of the owner's places: its photo with the price on it, then what is happening to it. */
export function PlaceCard({
  index,
  place,
  row,
  state,
  wide,
  question,
  data: { t, locale, now },
  actions,
}: {
  index: number;
  place: ListerPlace;
  row: Unit;
  state: PlaceState;
  /** Photo beside the words, for an owner with one or two places. */
  wide: boolean;
  /** A renter's message about this place that nobody has read yet. */
  question: Conversation | undefined;
  data: WorkspaceProps;
  actions: ReactNode;
}) {
  const photo = row.photos.length > 0;
  const passed = row.checks.filter((check) => check.date);
  const open = row.checks.filter((check) => !check.date);
  const list = listFormat(locale);
  const missing = place.missing.map((name) =>
    name in t.missing ? t.missing[name as keyof typeof t.missing] : name,
  );
  return (
    <article
      style={{ animationDelay: `${Math.min(index, 5) * 50}ms` }}
      className={cn(
        'group flex flex-col overflow-hidden rounded-lg border bg-surface shadow-rest motion-safe:animate-rise-in motion-safe:[animation-fill-mode:both]',
        state === 'hidden' || state === 'sentBack' ? 'border-accent/30' : 'border-line-strong',
        wide && 'md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]',
      )}
    >
      <div
        className={cn(
          'relative isolate flex items-end bg-midnight',
          !photo && 'min-h-44 bg-tint-mist',
          photo && (wide ? 'aspect-[16/10] md:aspect-auto md:min-h-[21rem]' : 'aspect-[16/10]'),
        )}
      >
        {photo && <Cover row={row} large className="absolute! inset-0 -z-1 rounded-none!" />}
        <p
          className={cn(
            'absolute top-3 left-3 inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium',
            chip[state],
          )}
        >
          <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
          {t[state]}
        </p>
        <div
          className={cn(
            'w-full px-4 pb-4 md:px-5',
            photo
              ? 'bg-linear-to-t from-midnight/88 via-midnight/70 to-transparent pt-14 text-on-midnight'
              : 'text-ink',
          )}
        >
          <p className="text-[2rem] leading-tight font-normal tracking-[-0.03em] tabular-nums">
            {row.amount}
          </p>
          <h2 className="text-[1.0625rem] leading-snug font-medium">{row.name}</h2>
        </div>
      </div>

      <div className={cn('flex min-w-0 flex-1 flex-col gap-5 p-4', wide ? 'md:p-7' : 'md:p-5')}>
        {state === 'live' && place.confirmedAt && (
          <VacancyDays confirmedAt={place.confirmedAt} now={now} locale={locale} t={t} />
        )}
        {place.fee && <ListingFee place={place} t={t} locale={locale} />}
        {state === 'hidden' &&
          (!place.fee || place.fee.state === 'paid' || place.availability === 'paused') && (
            <div>
              <p
                className={cn(
                  'text-xl font-medium tracking-[-0.02em] text-ink',
                  wide && 'md:text-[1.75rem] md:leading-tight [&:lang(bn)]:md:leading-snug',
                )}
              >
                {t.reminder}
              </p>
              <p className="mt-1.5 max-w-[46ch] text-[15px] text-muted">{t.explain}</p>
            </div>
          )}
        {state === 'sentBack' && place.sentBack && (
          <div>
            <p className="text-lg font-medium text-ink">
              {t.sentBackReason[place.sentBack.reason]}
            </p>
            {place.sentBack.note && (
              <blockquote className="mt-2 border-l-2 border-accent/40 pl-3 text-[15px] text-ink">
                {place.sentBack.note}
              </blockquote>
            )}
          </div>
        )}
        {state === 'draft' && (
          <p className="text-[15px] text-ink">
            {missing.length > 0
              ? fill(t.stillNeeds, { list: list.format(missing) })
              : t.readyToSend}
          </p>
        )}
        {state === 'review' && <p className="text-[15px] text-ink">{t.withTeam}</p>}
        {state === 'rented' && <p className="text-[15px] text-ink">{t.rentedNote}</p>}

        {question?.with && question.last && (
          <Link
            href={`/${locale}/messages/${question.id}`}
            className="group/ask flex items-center justify-between gap-4 rounded-md bg-sun-soft px-4 py-3 text-ink"
          >
            <span className="min-w-0">
              <span className="block text-sm text-accent">
                {fill(t.asked, { name: question.with.firstName[locale] })}
              </span>
              <span className="line-clamp-2 text-[15px]">
                {lastLine(question.last, t.lastMessage, locale)}
              </span>
            </span>
            <span className="inline-flex min-h-11 shrink-0 items-center text-sm font-medium text-navy underline-offset-4 group-hover/ask:underline">
              {t.reply}
            </span>
          </Link>
        )}

        {(passed.length > 0 || state === 'live' || state === 'hidden') && (
          <div className="text-sm">
            {passed.length > 0 && (
              <ul className="flex flex-wrap gap-x-4 gap-y-1 text-fresh-ink">
                {passed.map((check) => (
                  <li key={check.kind} className="inline-flex items-center gap-1.5">
                    <Check aria-hidden="true" className="size-4" strokeWidth={1.75} />
                    {check.label} · {check.date}
                  </li>
                ))}
              </ul>
            )}
            {open.length > 0 && (
              <p className="mt-1.5 text-muted">
                {fill(t.notChecked, { list: list.format(open.map((check) => check.label)) })}
              </p>
            )}
          </div>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-2">
          {actions}
          {/* Only an approved place has a public page. */}
          {place.review === 'approved' && (
            <Link
              className="inline-flex min-h-11 items-center gap-1 px-2 text-sm font-medium text-navy underline-offset-4 hover:underline"
              href={`/${locale}/listing/${place.id}`}
            >
              {t.preview}
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          )}
          {state === 'live' && (
            <Link
              className="inline-flex min-h-11 items-center gap-1.5 px-2 text-sm font-medium text-navy underline-offset-4 hover:underline"
              href={`/${locale}/listing/${place.id}/board`}
            >
              {t.board}
              <Printer size={16} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
