import type { MonthTotal } from '@findspace/contracts';
import { formatMonth, formatTaka } from '@findspace/i18n/format';
import { cn } from '@findspace/ui/cn';
import type { ConsoleData } from './desk-props';
import { address } from './route';

/** Six months side by side: what came in rises from the line, what went out hangs below it, both
    on one scale. Each month opens its own page. On phones every month is a row and its bars lie
    down, so there is room for the amounts. */
export function MonthBars({
  months,
  current,
  data: { d, locale },
}: {
  months: MonthTotal[];
  current: string;
  data: ConsoleData;
}) {
  const words = d.moneyView;
  const top = Math.max(1, ...months.flatMap(({ income, expense }) => [income, expense]));
  return (
    <ol className="grid gap-2 sm:grid-cols-6 md:gap-4">
      {months.map(({ month, income, expense }) => (
        <li key={month}>
          <a
            href={address('money', month)}
            aria-current={month === current ? 'date' : undefined}
            className="group block rounded-sm px-1 py-2 text-center hover:bg-subtle max-sm:grid max-sm:grid-cols-[4.75rem_minmax(0,1fr)] max-sm:gap-x-2 max-sm:text-left"
          >
            <Half up share={income / top} amount={income} label={words.in} locale={locale} />
            <Half share={expense / top} amount={expense} label={words.out} locale={locale} />
            <span className="block text-sm max-sm:col-start-1 max-sm:row-span-2 max-sm:row-start-1 max-sm:self-center sm:mt-2 text-muted group-aria-[current=date]:font-medium group-aria-[current=date]:text-ink">
              {formatMonth(month, locale)}
            </span>
          </a>
        </li>
      ))}
    </ol>
  );
}

function Half({
  up = false,
  share,
  amount,
  label,
  locale,
}: {
  /** What came in stands on the line; what went out hangs from it. */
  up?: boolean;
  share: number;
  amount: number;
  label: string;
  locale: ConsoleData['locale'];
}) {
  return (
    <span
      className={cn(
        'flex h-6 items-center gap-2 sm:h-28 sm:gap-1',
        up ? 'border-b border-ink sm:flex-col-reverse' : 'sm:flex-col',
      )}
    >
      <span
        style={{ '--share': share } as React.CSSProperties}
        className={cn(
          'block h-3 w-[calc(var(--share)*66%)] max-sm:rounded-r-[4px] sm:h-[calc(var(--share)*78%)] sm:w-full sm:max-w-12',
          up ? 'bg-navy sm:rounded-t-[4px]' : 'bg-on-midnight-muted sm:rounded-b-[4px]',
        )}
      />
      <span className={cn('text-xs text-muted tabular-nums', amount === 0 && 'sr-only')}>
        <span className="sr-only">{label} </span>
        {formatTaka(amount, locale)}
      </span>
    </span>
  );
}
