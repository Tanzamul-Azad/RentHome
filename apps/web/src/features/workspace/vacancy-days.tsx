import { fill, formatNumber, formatShortDate } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { cn } from '@findspace/ui/cn';
import { hoursLeft, leavesSearch, windowDays } from './place-state';
import type { WorkspaceProps } from './workspace-page';

/**
 * The fourteen days a confirmation lasts, one cell a day: used days are grey, the days left are
 * green, and maroon once two or fewer are left. The words beside it say the same.
 */
export function VacancyDays({
  confirmedAt,
  now,
  locale,
  t,
}: {
  confirmedAt: string;
  now: number;
  locale: Locale;
  t: WorkspaceProps['t'];
}) {
  const hours = hoursLeft(confirmedAt, now);
  const left = Math.ceil(hours / 24);
  const soon = hours <= 48;
  const date = (at: number) => formatShortDate(new Date(at), locale);
  return (
    <div>
      <p className="flex flex-wrap items-baseline justify-between gap-x-4 text-sm">
        <span className={cn('font-medium', soon ? 'text-accent' : 'text-fresh-ink')}>
          {hours > 48
            ? fill(t.daysLeft, { n: formatNumber(Math.floor(hours / 24), locale) })
            : fill(t.hoursLeft, { n: formatNumber(hours, locale) })}
        </span>
      </p>
      <span aria-hidden="true" className="mt-2 grid grid-cols-14 gap-1">
        {Array.from({ length: windowDays }, (_, day) => (
          <span
            key={day}
            className={cn(
              'h-6 rounded-[3px]',
              day < windowDays - left ? 'bg-line' : soon ? 'bg-accent' : 'bg-fresh-dot/75',
            )}
          />
        ))}
      </span>
      <p className="mt-1.5 flex justify-between gap-4 text-xs text-muted">
        <span>{fill(t.confirmedOn, { date: date(Date.parse(confirmedAt)) })}</span>
        <span className="text-right">
          {fill(t.leavesOn, { date: date(leavesSearch(confirmedAt)) })}
        </span>
      </p>
    </div>
  );
}
