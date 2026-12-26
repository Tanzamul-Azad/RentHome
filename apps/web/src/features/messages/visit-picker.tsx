'use client';

import { useId, useState } from 'react';
import { X } from 'lucide-react';
import { fill, formatDhakaTime, formatShortDate, formatWeekday } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { Button } from '@findspace/ui/button';
import { cn } from '@findspace/ui/cn';
import type { Dictionary } from '@/i18n/dictionary';
import { visitTime } from './visit-words';

const DAYS = 10;
/** Daylight and early evening; the API takes 8 am to 8 pm. */
const HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
const HOUR = 3_600_000;
const DHAKA = 6 * HOUR;

/** The times someone can still come, by day in Dhaka. A time less than an hour away is too soon. */
function openTimes(now: number): Date[][] {
  const midnight = Math.floor((now + DHAKA) / (24 * HOUR)) * 24 * HOUR - DHAKA;
  return Array.from({ length: DAYS + 1 }, (_, day) =>
    HOURS.map((hour) => midnight + (day * 24 + hour) * HOUR)
      .filter((at) => at > now + HOUR)
      .map((at) => new Date(at)),
  )
    .filter((times) => times.length > 0)
    .slice(0, DAYS);
}

/**
 * Pick a day and an hour to see a place. Where a phone is too low for all of it, the choices scroll
 * and the buttons stay.
 */
export function VisitPicker({
  onPick,
  onClose,
  busy,
  locale,
  t,
}: {
  onPick: (at: Date) => void;
  onClose: () => void;
  busy: boolean;
  locale: Locale;
  t: Dictionary['messages']['visit'];
}) {
  const name = useId();
  const [days] = useState(() => openTimes(Date.now()));
  const [day, setDay] = useState(0);
  const [at, setAt] = useState<Date>();
  const times = days[day] ?? [];

  return (
    <div className="flex min-h-0 flex-col gap-4 max-md:gap-3">
      <div className="grid gap-4 max-lg:-mx-1 max-lg:min-h-0 max-lg:overflow-y-auto max-lg:px-1 max-md:gap-3">
        <fieldset className="min-w-0">
          <legend className="mb-2 text-sm font-medium text-ink">{t.day}</legend>
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1.5 [scrollbar-width:thin]">
            {days.map(([first], i) => (
              <Choice key={i} name={`${name}-day`} checked={i === day} onPick={() => setDay(i)}>
                <span className="text-xs opacity-80">{first && formatWeekday(first, locale)}</span>
                <span className="font-medium whitespace-nowrap">
                  {first && formatShortDate(first, locale)}
                </span>
              </Choice>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-ink">{t.hour}</legend>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(5.75rem,1fr))] gap-2">
            {times.map((time) => (
              <Choice
                key={time.getTime()}
                name={`${name}-hour`}
                checked={time.getTime() === at?.getTime()}
                onPick={() => setAt(time)}
              >
                <span className="whitespace-nowrap">{formatDhakaTime(time, locale)}</span>
              </Choice>
            ))}
          </div>
        </fieldset>
        <p className="text-[13px] text-muted">{t.note}</p>
      </div>
      <div className="flex shrink-0 gap-2">
        <Button
          size="md"
          className="h-auto min-h-11 min-w-0 flex-1 py-1.5 text-balance whitespace-normal max-sm:px-3"
          loading={busy}
          disabled={!at}
          onClick={() => at && onPick(at)}
        >
          {at ? fill(t.send, { when: visitTime(at, locale) }) : t.pick}
        </Button>
        <Button size="md" variant="quiet" className="shrink-0 max-sm:px-3" onClick={onClose}>
          <X aria-hidden="true" className="sm:hidden" strokeWidth={1.7} />
          <span className="max-sm:sr-only">{t.close}</span>
        </Button>
      </div>
    </div>
  );
}

function Choice({
  name,
  checked,
  onPick,
  children,
}: {
  name: string;
  checked: boolean;
  onPick: () => void;
  children: React.ReactNode;
}) {
  return (
    <label
      className={cn(
        'relative flex min-h-11 shrink-0 cursor-pointer flex-col items-center justify-center rounded-sm border px-3 py-1.5 text-sm tabular-nums has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-navy',
        checked
          ? 'border-navy bg-navy text-canvas'
          : 'border-line-strong bg-surface text-ink hover:border-navy',
      )}
    >
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onPick}
        className="absolute inset-0 cursor-pointer opacity-0"
      />
      {children}
    </label>
  );
}
