'use client';

import Link from 'next/link';
import { useEffect, useId, useSyncExternalStore, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import { fill, formatNumber } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { buttonStyles } from '@findspace/ui/button';
import { cn } from '@findspace/ui/cn';
import { isStarted, parseAmount, saveDraft, useDraft, useMemoryOnlyDraft } from './draft';
import { steps, type ListText, type Step } from './step-types';

/* The pieces every step of the list flow shares: progress, layout, fields and the last buttons. */

const choice =
  'relative inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-[15px] hover:border-ink has-checked:border-navy has-checked:bg-navy has-checked:text-canvas has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-navy';
export const input = 'ui-input tabular-nums';

/** True once the browser has read the saved draft (after hydration). */
export function useHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

/** Where the lister is, the way back to finished steps, and that nothing typed is lost. */
export function Progress({ step, t, locale }: { step: Step; t: ListText; locale: Locale }) {
  const index = steps.indexOf(step);
  const draft = useDraft();
  const started = isStarted(draft);
  useEffect(() => {
    if (started && draft.resume !== step) saveDraft({ resume: step });
  }, [draft.resume, started, step]);
  const memoryOnly = useMemoryOnlyDraft();
  return (
    <header className="mb-6 md:mb-10">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <div>
          <p className="text-[15px] text-muted">
            {fill(t.list.progress, {
              n: formatNumber(index + 1, locale),
              total: formatNumber(steps.length, locale),
            })}
          </p>
          <h1 className="title-reveal mt-1 text-[2rem] leading-tight tracking-[-0.03em] md:text-[2.75rem]">
            {t.list.stepNames[step]}
          </h1>
        </div>
        {started && (
          <div className="flex flex-wrap items-center gap-x-5 text-[15px]">
            {!memoryOnly && (
              <span className="inline-flex items-center gap-2 text-muted">
                <Check className="motion-check size-4" aria-hidden="true" />
                {t.list.review.saved}
              </span>
            )}
            <Link
              className="inline-flex min-h-11 items-center underline underline-offset-4"
              href={`/${locale}/list`}
            >
              {t.list.review.pause}
            </Link>
          </div>
        )}
      </div>
      <ol className="mt-4 grid grid-cols-3 gap-2" aria-label={t.list.metaTitle}>
        {steps.map((name, i) => (
          <li key={name} className="text-[14px]">
            <span
              className={cn('block h-1 rounded-full', i <= index ? 'bg-navy' : 'bg-line-strong')}
            />
            {i < index ? (
              <Link
                href={`/${locale}/list/${name}${step === 'review' ? '?edit=review' : ''}`}
                transitionTypes={['nav-back']}
                className="inline-flex min-h-11 items-center gap-1.5 text-navy underline underline-offset-4"
              >
                <Check className="motion-check size-4" aria-hidden="true" />
                {t.list.stepNames[name]}
              </Link>
            ) : (
              <span
                className={cn(
                  'inline-flex min-h-11 items-center',
                  i === index ? 'font-medium' : 'text-muted',
                )}
                aria-current={i === index ? 'step' : undefined}
              >
                {t.list.stepNames[name]}
              </span>
            )}
          </li>
        ))}
      </ol>
      {memoryOnly && (
        <p role="status" className="mt-3 text-[15px] text-accent">
          {t.list.memoryOnly}
        </p>
      )}
    </header>
  );
}

/** The questions, with what renters will see kept beside them on wide screens. */
export function StepColumns({ children, aside }: { children: ReactNode; aside: ReactNode }) {
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-10">
      <div className="flex min-w-0 flex-col gap-3">{children}</div>
      <aside className="max-lg:hidden lg:sticky lg:top-24 lg:self-start">{aside}</aside>
    </div>
  );
}

/** Questions that belong together, on one ground. */
export function Panel({
  id,
  title,
  className,
  children,
}: {
  id?: string;
  title: string;
  className?: string;
  children: ReactNode;
}) {
  const heading = useId();
  return (
    <section
      id={id}
      aria-labelledby={heading}
      className={cn(
        'min-w-0 scroll-mt-24 rounded-xl p-5 md:p-8',
        className ?? 'border border-line bg-surface',
      )}
    >
      <h2 id={heading} className="text-[1.375rem] leading-snug tracking-[-0.02em]">
        {title}
      </h2>
      <div className="mt-5 flex flex-col gap-7">{children}</div>
    </section>
  );
}

export function Field({
  legend,
  hint,
  error,
  children,
}: {
  legend: string;
  hint?: string;
  error?: string | null;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <fieldset
      className="min-w-0"
      aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
    >
      <legend className="float-left w-full text-[15px] font-medium">{legend}</legend>
      {hint && (
        <p id={`${id}-hint`} className="clear-left pt-0.5 text-[15px] text-muted">
          {hint}
        </p>
      )}
      <div className="clear-left flex flex-wrap gap-2 pt-3">{children}</div>
      {error && (
        <p id={`${id}-error`} className="mt-3 text-[15px] text-accent">
          {error}
        </p>
      )}
    </fieldset>
  );
}

export function Radio<T extends string>({
  name,
  value,
  checked,
  onChange,
  children,
}: {
  name: string;
  value: T;
  checked: boolean;
  onChange: (value: T) => void;
  children: ReactNode;
}) {
  return (
    <label className={choice}>
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={() => onChange(value)}
        className="sr-only"
      />
      {children}
    </label>
  );
}

/** Any number of answers; `value` is the ones chosen. */
export function Checks<T extends string>({
  options,
  value,
  labels,
  onChange,
}: {
  options: readonly T[];
  value: readonly T[];
  labels: Record<T, string>;
  onChange: (value: T[]) => void;
}) {
  return options.map((option) => {
    const on = value.includes(option);
    return (
      <label key={option} className={choice}>
        <input
          type="checkbox"
          className="sr-only"
          checked={on}
          onChange={() => onChange(on ? value.filter((v) => v !== option) : [...value, option])}
        />
        {on && <Check className="motion-check -ml-1 size-4" aria-hidden="true" strokeWidth={2.2} />}
        {labels[option]}
      </label>
    );
  });
}

export function NumberField({
  name,
  invalid,
  describedBy,
  label,
  max = 99,
  value,
  onChange,
}: {
  name?: string;
  invalid?: boolean;
  /** The id of the message that says what is wrong. */
  describedBy?: string;
  label: string;
  /** The largest number the box takes. */
  max?: number;
  value: number | null;
  onChange: (value: number | null) => void;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="text-[15px] font-medium">
        {label}
      </label>
      <input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        name={name}
        aria-invalid={invalid}
        aria-describedby={invalid ? describedBy : undefined}
        value={value ?? ''}
        onChange={(event) => {
          const parsed = parseAmount(event.target.value);
          if (parsed !== 'invalid' && (parsed === null || parsed <= max)) onChange(parsed);
        }}
        className={cn(input, 'mt-2')}
      />
    </div>
  );
}

export function StepActions({
  back,
  busy = false,
  children,
}: {
  back: { href: string; label: string };
  busy?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="mt-5 flex items-center justify-between gap-4">
      <Link
        href={back.href}
        transitionTypes={['nav-back']}
        className={buttonStyles({ variant: 'secondary', size: 'lg' })}
      >
        {back.label}
      </Link>
      <button
        type="submit"
        disabled={busy}
        aria-busy={busy}
        className={buttonStyles({ size: 'lg' })}
      >
        {children}
      </button>
    </div>
  );
}
