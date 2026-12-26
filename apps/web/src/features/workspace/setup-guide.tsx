import type { ReactNode } from 'react';
import { fill, formatNumber } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { cn } from '@findspace/ui/cn';
import type { WorkspaceProps } from './workspace-page';

export interface Step {
  id: keyof WorkspaceProps['t']['steps'];
  done: boolean;
  /** The step's one action, shown only when it comes next. */
  go: ReactNode;
}

/** The owner's way in, on one line: how far they are, the next step and its button. */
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
  const next = steps.find((step) => !step.done);
  if (!next) return null;
  const number = (n: number) => formatNumber(n, locale);
  return (
    <section
      aria-label={t.guideTitle}
      className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-lg bg-navy px-4 py-4 md:flex-nowrap md:px-6"
    >
      <div className="shrink-0">
        <p className="text-sm text-on-midnight-muted tabular-nums">
          {fill(t.guideProgress, {
            n: number(steps.filter((step) => step.done).length),
            total: number(steps.length),
          })}
        </p>
        <span aria-hidden="true" className="mt-1.5 flex gap-1">
          {steps.map((step) => (
            <span
              key={step.id}
              className={cn('h-1.5 w-7 rounded-full', step.done ? 'bg-sun' : 'bg-canvas/25')}
            />
          ))}
        </span>
      </div>
      <p className="min-w-0 text-[15px] text-on-midnight max-md:basis-full md:flex-1">
        <span className="font-medium">{t.steps[next.id].title}.</span> {t.steps[next.id].body}
      </p>
      <div className="flex shrink-0 items-center gap-2">
        {/* The workspace's own buttons are navy, which would vanish on this card. */}
        <div className="*:bg-canvas *:text-ink *:hover:bg-surface *:focus-visible:outline-canvas">
          {next.go}
        </div>
        <button
          type="button"
          onClick={onHide}
          className="min-h-11 rounded-sm px-3 text-sm font-medium text-on-midnight-muted hover:bg-canvas/10 hover:text-canvas focus-visible:outline-canvas"
        >
          {t.guideHide}
        </button>
      </div>
    </section>
  );
}
