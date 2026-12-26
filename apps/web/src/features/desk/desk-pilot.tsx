import type { PilotMeasure } from '@findspace/contracts';
import { Check } from 'lucide-react';
import { fill, formatNumber } from '@findspace/i18n/format';
import { cn } from '@findspace/ui/cn';
import type { DeskProps } from './desk-props';

/** How the service is doing: the north star first and larger, then each measure and its target. */
export function DeskPilot({ measures, data }: { measures: PilotMeasure[]; data: DeskProps }) {
  const { d, locale } = data;
  const value = ({ unit }: PilotMeasure, amount: number) => {
    const n = formatNumber(amount, locale);
    if (unit === 'hours' && amount < 1) return d.underHour;
    return unit === 'count' ? n : fill(unit === 'percent' ? d.percent : d.hoursUnit, { n });
  };
  const known = measures.filter((m) => m.key in d.measures);
  return (
    <ul className="grid gap-px overflow-hidden rounded-lg border border-line-strong bg-line sm:grid-cols-2 xl:grid-cols-3">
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
              'flex p-5 max-sm:flex-wrap max-sm:items-baseline max-sm:justify-between max-sm:gap-x-4 max-sm:gap-y-1.5 sm:min-h-48 sm:flex-col md:p-6',
              lead ? 'bg-navy text-on-midnight *:text-inherit' : 'bg-surface',
            )}
          >
            <h3 className="w-full text-[15px] font-medium text-ink">{text.title}</h3>
            <p className="w-full text-sm text-muted sm:mt-1">{text.body}</p>
            {measure.value === null ? (
              <p className="pt-3 text-muted sm:mt-auto sm:pt-6">{d.nothing}</p>
            ) : (
              <p
                className={cn(
                  'pt-4 tracking-[-0.04em] text-ink tabular-nums sm:mt-auto sm:pt-6',
                  lead ? 'text-[4rem]/none' : 'text-[2.25rem]/none sm:text-[2.75rem]/none',
                )}
              >
                {value(measure, measure.value)}
              </p>
            )}
            {(measure.target !== null || measure.basedOn !== null) && (
              <p className="flex flex-wrap gap-x-3 text-sm text-muted sm:mt-3">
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
