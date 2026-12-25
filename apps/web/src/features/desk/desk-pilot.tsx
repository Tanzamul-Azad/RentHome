import type { PilotMeasure } from '@renthome/contracts';
import { Check } from 'lucide-react';
import { fill, formatNumber } from '@renthome/i18n/format';
import { cn } from '@renthome/ui/cn';
import type { DeskProps } from './desk-props';

/** How the pilot is doing: the north star large, then each measure against its gate. */
export function DeskPilot({ measures, data }: { measures: PilotMeasure[]; data: DeskProps }) {
  const { d, locale } = data;
  const value = ({ unit }: PilotMeasure, amount: number) => {
    const n = formatNumber(amount, locale);
    if (unit === 'hours' && amount < 1) return d.underHour;
    return unit === 'count' ? n : fill(unit === 'percent' ? d.percent : d.hoursUnit, { n });
  };
  const known = measures.filter((m) => m.key in d.measures);
  return (
    <ul className="grid gap-px overflow-hidden rounded-lg border border-line-strong bg-line sm:grid-cols-2 xl:grid-cols-4">
      {known.map((measure, i) => {
        const text = d.measures[measure.key as keyof typeof d.measures];
        const met =
          measure.value !== null &&
          measure.target !== null &&
          (measure.atMost ? measure.value <= measure.target : measure.value >= measure.target);
        const lead = i === 0;
        return (
          <li
            key={measure.key}
            className={cn(
              'flex min-h-48 flex-col p-5 md:p-6',
              // The lead fills four cells and the last one two, so the board has no hole.
              i === known.length - 1 && 'sm:col-span-2',
              lead ? 'bg-midnight text-on-midnight sm:col-span-2 sm:row-span-2' : 'bg-surface',
            )}
          >
            <h2 className={cn('font-medium', lead ? 'text-xl' : 'text-[15px] text-ink')}>
              {text.title}
            </h2>
            <p className={cn('mt-1 text-sm', lead ? 'text-on-midnight/75' : 'text-muted')}>
              {text.body}
            </p>
            {measure.value === null ? (
              <p className={cn('mt-auto pt-6', lead ? 'text-on-midnight/75' : 'text-muted')}>
                {d.nothing}
              </p>
            ) : (
              <p
                className={cn(
                  'mt-auto pt-6 tracking-[-0.04em] tabular-nums',
                  lead ? 'text-[6rem]/none md:text-[9rem]/none' : 'text-[2.75rem]/none text-ink',
                )}
              >
                {value(measure, measure.value)}
              </p>
            )}
            {(measure.target !== null || measure.basedOn !== null) && (
              <p className="mt-3 flex flex-wrap gap-x-3 text-sm text-muted">
                {measure.target !== null && (
                  <span className={cn(met && 'inline-flex items-center gap-1 text-fresh-ink')}>
                    {met && <Check aria-hidden="true" className="size-4" strokeWidth={1.8} />}
                    {fill(measure.atMost ? d.atMost : d.target, {
                      n: value(measure, measure.target),
                    })}
                    {met && <span className="sr-only">{d.met}</span>}
                  </span>
                )}
                {!!measure.basedOn && (
                  <span>{fill(d.basedOn, { n: formatNumber(measure.basedOn, locale) })}</span>
                )}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
