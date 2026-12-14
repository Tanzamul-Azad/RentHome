import { useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { fill, formatNumber } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import { cn } from '@renthome/ui/cn';
import type { WorkspaceProps } from './workspace-page';

export type StepId = keyof WorkspaceProps['t']['steps'];
export interface Step {
  id: StepId;
  done: boolean;
  /** The step's button: a link or an action, shown only on the step to do next. */
  go: React.ReactNode;
}

/**
 * The owner's way in: how bharaghor works in three phrases, then each setup step with its state, read
 * from the owner's own places. Only the next step is open, with its one action.
 */
export function SetupGuide({
  steps,
  t,
  locale,
  onHide,
}: {
  steps: Step[];
  t: WorkspaceProps['t'];
  locale: Locale;
  onHide: () => void;
}) {
  const [showDone, setShowDone] = useState(false);
  const done = steps.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done);
  const number = (n: number) => formatNumber(n, locale);
  const progress = fill(t.guideProgress, { n: number(done), total: number(steps.length) });
  return (
    <section
      aria-labelledby="guide-title"
      className="mb-8 overflow-hidden rounded-lg border border-line bg-surface shadow-rest motion-safe:animate-rise-in"
    >
      <div className="grid gap-5 bg-linear-135 from-tint-sky to-tint-mint p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div className="min-w-0">
          <h2 id="guide-title" className="text-xl tracking-tight text-navy sm:text-2xl">
            {t.guideTitle}
          </h2>
          <ol className="mt-3 flex flex-wrap items-center gap-2 text-sm text-navy">
            {t.how.map((phrase, i) => (
              <li
                key={phrase}
                className="inline-flex items-center gap-2 rounded-full bg-surface/75 py-1 pr-3 pl-1"
              >
                <span className="grid size-6 place-items-center rounded-full bg-navy text-xs text-canvas tabular-nums">
                  {number(i + 1)}
                </span>
                {phrase}
              </li>
            ))}
          </ol>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {/* Below lg the done steps' own row carries the progress, so it is not said twice. */}
          <div className={cn('min-w-44', done > 0 && 'max-lg:hidden')}>
            <p className="text-sm font-medium text-navy tabular-nums">{progress}</p>
            <span aria-hidden="true" className="mt-2 flex gap-1">
              {steps.map((step, i) => (
                <span
                  key={step.id}
                  className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface"
                >
                  {step.done && (
                    <span
                      className="block h-full origin-left rounded-full bg-fresh-dot motion-safe:animate-grow"
                      style={{ animationDelay: `${i * 90}ms` }}
                    />
                  )}
                </span>
              ))}
            </span>
          </div>
          <button
            type="button"
            onClick={onHide}
            className="min-h-11 text-sm font-medium text-navy underline underline-offset-4"
          >
            {t.guideHide}
          </button>
        </div>
      </div>
      {/* Below lg the done steps fold into one row that opens them, so the next step comes first. */}
      {done > 0 && (
        <button
          type="button"
          aria-expanded={showDone}
          aria-controls="guide-steps"
          onClick={() => setShowDone(!showDone)}
          className="group flex min-h-14 w-full items-center gap-4 border-b border-line px-5 py-2.5 text-left hover:bg-subtle sm:px-6 lg:hidden"
        >
          <span aria-hidden="true" className="flex shrink-0 -space-x-2.5">
            {steps
              .filter((s) => s.done)
              .map((s) => (
                <span
                  key={s.id}
                  className="grid size-8 place-items-center rounded-full bg-tint-mint text-fresh-ink ring-2 ring-surface"
                >
                  <Check size={15} strokeWidth={2.25} />
                </span>
              ))}
          </span>
          <span className="min-w-0 flex-1 text-sm font-medium text-navy tabular-nums">
            {progress}
          </span>
          <ChevronDown
            size={20}
            aria-hidden="true"
            className="shrink-0 text-muted motion-safe:transition-transform motion-safe:duration-200 group-aria-expanded:rotate-180"
          />
        </button>
      )}
      {/* Wide screens: the steps as one row, with the next step's detail and action under it. */}
      <ol
        id="guide-steps"
        className="divide-y divide-line lg:grid lg:grid-cols-5 lg:divide-x lg:divide-y-0"
      >
        {steps.map((step, i) => {
          const current = step === next;
          const text = t.steps[step.id];
          return (
            <li
              key={step.id}
              aria-current={current ? 'step' : undefined}
              className={cn(
                'flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-3.5 sm:flex-nowrap sm:px-6 lg:flex-col lg:items-start lg:gap-3 lg:px-5 lg:py-4',
                current && 'lg:shadow-[inset_0_3px_0_var(--color-navy)]',
                step.done && !showDone && 'max-lg:hidden',
              )}
            >
              <span
                className={cn(
                  'grid size-8 shrink-0 place-items-center rounded-full text-sm font-medium tabular-nums',
                  step.done && 'bg-tint-mint text-fresh-ink',
                  current && 'bg-navy text-canvas',
                  !step.done && !current && 'border border-line-strong text-muted',
                )}
              >
                {step.done ? (
                  <Check size={16} aria-label={t.stepDone} strokeWidth={2.25} />
                ) : (
                  number(i + 1)
                )}
              </span>
              <div className="min-w-0 flex-1 basis-48 lg:basis-auto">
                <p
                  className={cn(
                    'leading-snug font-medium max-sm:[&:lang(bn)]:leading-[1.6]',
                    step.done ? 'text-muted' : 'text-ink',
                    'lg:text-sm',
                  )}
                >
                  {text.title}
                </p>
                {current && (
                  <p className="mt-1 max-w-[62ch] text-sm text-muted max-sm:[&:lang(bn)]:leading-[1.6] lg:hidden">
                    {text.body}
                  </p>
                )}
              </div>
              {/* Phones: the action lines up under the step's text, not under its number. */}
              {current && <div className="max-sm:pl-12 lg:hidden">{step.go}</div>}
            </li>
          );
        })}
      </ol>
      {next && (
        <div className="hidden items-center justify-between gap-6 border-t border-line px-6 py-4 lg:flex">
          <p className="max-w-[70ch] text-sm text-muted">
            <span className="font-medium text-ink">{t.steps[next.id].title}.</span>{' '}
            {t.steps[next.id].body}
          </p>
          {next.go}
        </div>
      )}
    </section>
  );
}
