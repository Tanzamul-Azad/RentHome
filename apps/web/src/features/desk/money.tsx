'use client';

import { useCallback, useState } from 'react';
import type { MoneyBook, MoneyEntry, MoneyKind } from '@renthome/contracts';
import { ChevronLeft, ChevronRight, Download, Plus } from 'lucide-react';
import { fill, formatDay, formatMonth, formatTaka } from '@renthome/i18n/format';
import { cn } from '@renthome/ui/cn';
import { primary, secondary, WorkspaceHead } from '@/features/workspace/shared';
import { Ask } from './ask';
import { fetchMoney, moneyFile, reverseMoney } from './desk-api';
import type { ConsoleData, SectionProps } from './desk-props';
import { Loaded } from './loaded';
import { MoneyAdd } from './money-add';
import { MonthBars } from './month-bars';
import { dhakaDay, FIRST_MONTH, shiftMonth } from './months';
import { address, go } from './route';
import { useFetched } from './use-fetched';

/** A square button that only shows an arrow. */
const arrow =
  'grid size-11 shrink-0 place-items-center rounded-sm border border-line-strong bg-surface text-navy';

/** The money book, a month at a time: what came in, what went out, and every entry behind it. */
export function MoneySection({ data, path, say }: SectionProps) {
  const { d, locale, now } = data;
  const words = d.moneyView;
  const thisMonth = dhakaDay(now).slice(0, 7);
  const asked = path[0] ?? '';
  const month =
    /^\d{4}-(0[1-9]|1[0-2])$/.test(asked) && asked >= FIRST_MONTH && asked <= thisMonth
      ? asked
      : thisMonth;
  const book = useFetched(useCallback(() => fetchMoney(month), [month]));
  const [adding, setAdding] = useState(false);
  const [undoing, setUndoing] = useState<MoneyEntry>();
  const step = (to: string, label: string, open: boolean, Icon: typeof ChevronLeft) =>
    open ? (
      <a href={address('money', to)} aria-label={label} className={cn(arrow, 'hover:border-navy')}>
        <Icon aria-hidden="true" className="size-5" strokeWidth={1.7} />
      </a>
    ) : (
      <span className={cn(arrow, 'opacity-40')}>
        <Icon aria-hidden="true" className="size-5" strokeWidth={1.7} />
      </span>
    );
  return (
    <>
      <WorkspaceHead
        title={formatMonth(month, locale)}
        lede={words.lede}
        action={
          <button type="button" className={cn(primary, 'gap-2')} onClick={() => setAdding(true)}>
            <Plus aria-hidden="true" className="size-4.5" strokeWidth={1.8} />
            {words.add}
          </button>
        }
      />
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {step(shiftMonth(month, -1), words.previous, month > FIRST_MONTH, ChevronLeft)}
        {step(shiftMonth(month, 1), words.next, month < thisMonth, ChevronRight)}
        <a href={moneyFile(month)} download className={cn(secondary, 'gap-2')}>
          <Download aria-hidden="true" className="size-4.5" strokeWidth={1.7} />
          {words.file}
        </a>
      </div>
      <Loaded from={book} d={d} className="h-[32rem]">
        {(seen) =>
          seen.months.every(({ income, expense }) => income === 0 && expense === 0) &&
          seen.entries.length === 0 ? (
            <p className="max-w-[52ch] rounded-lg bg-tint-sky p-6 text-lg text-pretty text-ink md:p-8">
              {words.empty}
            </p>
          ) : (
            <>
              <Totals book={seen} data={data} />
              <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                <section
                  aria-labelledby="trend"
                  className="rounded-lg border border-line-strong bg-surface p-5 md:p-6"
                >
                  <h2 id="trend" className="text-lg text-ink">
                    {words.trend}
                  </h2>
                  {seen.months.some(({ income, expense }) => income !== 0 || expense !== 0) ? (
                    <>
                      <p className="mb-4 text-sm text-muted">{words.trendLede}</p>
                      <MonthBars months={seen.months} current={seen.month} data={data} />
                    </>
                  ) : (
                    <p className="mt-2 text-muted">{words.quiet}</p>
                  )}
                </section>
                <section
                  aria-labelledby="where"
                  className="rounded-lg border border-line-strong bg-surface p-5 md:p-6"
                >
                  <h2 id="where" className="text-lg text-ink">
                    {words.where}
                  </h2>
                  {seen.categories.length === 0 && (
                    <p className="mt-2 text-muted">{words.noEntries}</p>
                  )}
                  <ByKind kind="income" book={seen} data={data} />
                  <ByKind kind="expense" book={seen} data={data} />
                </section>
              </div>
              <section aria-labelledby="entries" className="mt-10">
                <h2 id="entries" className="mb-4 text-2xl tracking-tight text-ink">
                  {words.entries}
                </h2>
                {seen.entries.length === 0 ? (
                  <p className="text-lg text-muted">{words.noEntries}</p>
                ) : (
                  <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line-strong bg-surface">
                    {seen.entries.map((entry) => (
                      <Row key={entry.reference} entry={entry} data={data} onUndo={setUndoing} />
                    ))}
                  </ul>
                )}
              </section>
            </>
          )
        }
      </Loaded>
      {adding && (
        <MoneyAdd
          data={data}
          onClose={() => setAdding(false)}
          onSaved={(entry) => {
            setAdding(false);
            say({
              ok: true,
              text: fill(words.saved, {
                amount: formatTaka(entry.amount, locale),
                reference: entry.reference,
              }),
            });
            const its = entry.happenedOn.slice(0, 7);
            if (its === month) book.reload();
            else go('money', its);
          }}
        />
      )}
      {undoing && (
        <Ask
          title={fill(words.undoTitle, { reference: undoing.reference })}
          lede={words.undoLede}
          label={words.undoReason}
          hint={d.peopleView.reasonHint}
          max={200}
          action={words.undoSave}
          data={data}
          onClose={() => setUndoing(undefined)}
          onSend={async (reason, key) => {
            await reverseMoney(undoing.reference, reason, key);
            setUndoing(undefined);
            say({ ok: true, text: fill(words.undone, { reference: undoing.reference }) });
            book.reload();
          }}
        />
      )}
    </>
  );
}

function Totals({
  book: { income, expense },
  data: { d, locale },
}: {
  book: MoneyBook;
  data: ConsoleData;
}) {
  const words = d.moneyView;
  const left = income - expense;
  const cells = [
    { label: left < 0 ? words.short : words.left, amount: Math.abs(left), lead: true },
    { label: words.in, amount: income, lead: false },
    { label: words.out, amount: expense, lead: false },
  ];
  return (
    <dl className="grid gap-px overflow-hidden rounded-lg border border-line-strong bg-line sm:grid-cols-2 xl:grid-cols-[2fr_1fr_1fr]">
      {cells.map(({ label, amount, lead }) => (
        <div
          key={label}
          className={cn(
            'p-5 md:p-6',
            lead
              ? 'bg-midnight text-on-midnight sm:max-xl:col-span-2'
              : 'bg-surface max-sm:flex max-sm:items-baseline max-sm:justify-between max-sm:gap-4 max-sm:py-4',
          )}
        >
          <dt className={cn('text-[15px]', lead ? 'text-on-midnight-muted' : 'text-muted')}>
            {label}
          </dt>
          <dd
            className={cn(
              'tracking-[-0.03em] tabular-nums',
              lead
                ? 'mt-3 text-[3rem]/none md:text-[4.5rem]/none'
                : 'text-[1.75rem]/none text-ink sm:mt-3 sm:text-[2.25rem]/none',
            )}
          >
            {formatTaka(amount, locale)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Where one side's money came from or went, the largest first. */
function ByKind({
  kind,
  book,
  data: { d, locale },
}: {
  kind: MoneyKind;
  book: MoneyBook;
  data: ConsoleData;
}) {
  const words = d.moneyView;
  const rows = book.categories.filter((row) => row.kind === kind);
  const top = Math.max(1, ...rows.map(({ amount }) => amount));
  if (rows.length === 0) return null;
  return (
    <div className="mt-4">
      <h3 className="text-sm text-muted">{words[kind]}</h3>
      <ul className="mt-2 grid gap-3">
        {rows.map(({ category, amount }) => (
          <li key={category}>
            <p className="flex justify-between gap-4 text-[15px] text-ink">
              {words.categories[category]}
              <span className="tabular-nums">{formatTaka(amount, locale)}</span>
            </p>
            <span
              aria-hidden="true"
              style={{ width: `${(Math.max(0, amount) / top) * 100}%` }}
              className={cn(
                'mt-1.5 block h-2 origin-left rounded-r-[4px] motion-safe:animate-grow',
                kind === 'income' ? 'bg-navy' : 'bg-on-midnight-muted',
              )}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Row({
  entry,
  data: { d, locale },
  onUndo,
}: {
  entry: MoneyEntry;
  data: ConsoleData;
  onUndo: (entry: MoneyEntry) => void;
}) {
  const words = d.moneyView;
  // An undo takes away: money in that never came lowers the income.
  const adds = (entry.kind === 'income') === (entry.reverses === null);
  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-1 p-4 md:grid-cols-[5rem_minmax(0,1fr)_auto_6.5rem] md:px-5">
      <time dateTime={entry.happenedOn} className="text-sm text-muted">
        {formatDay(entry.happenedOn, locale)}
      </time>
      <div className="min-w-0 max-md:col-span-2 max-md:row-start-2">
        <p className="font-medium text-ink">
          {words.categories[entry.category]}
          {entry.reversed && (
            <span className="ml-2 rounded-full bg-subtle px-2.5 py-0.5 text-sm font-normal text-muted">
              {words.undoneTag}
            </span>
          )}
        </p>
        <p className="text-sm wrap-anywhere text-muted">
          {[
            entry.reverses && fill(words.undoes, { reference: entry.reverses }),
            entry.note,
            words.methods[entry.method],
            entry.by && fill(words.by, { name: entry.by }),
          ]
            .filter(Boolean)
            .join(' · ')}{' '}
          · <span className="max-lg:whitespace-nowrap">{entry.reference}</span>
        </p>
      </div>
      <p
        className={cn(
          'text-right text-lg tabular-nums',
          entry.reversed || entry.reverses ? 'text-muted' : 'text-ink',
        )}
      >
        {adds ? '+' : '−'}
        {formatTaka(entry.amount, locale)}
      </p>
      <div className="text-right max-md:col-span-2 max-md:text-left">
        {!entry.reversed && !entry.reverses && (
          <button
            type="button"
            aria-label={`${words.undo}: ${entry.reference}`}
            onClick={() => onUndo(entry)}
            className="min-h-11 text-sm font-medium text-navy underline-offset-4 hover:underline"
          >
            {words.undo}
          </button>
        )}
      </div>
    </li>
  );
}
