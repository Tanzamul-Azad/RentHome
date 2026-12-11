'use client';

import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Check, SlidersHorizontal, X } from 'lucide-react';
import { fill, formatNumber } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import { cn } from '@renthome/ui/cn';
import { chipBase, chipState } from './chip';
import { countMatches, noChoice, sheetHref, type Facet, type SheetChoice } from './facet-count';
import styles from './modal.module.css';

export interface SheetOption {
  value: string;
  label: string;
}

export interface SheetText {
  open: string;
  active: string;
  close: string;
  area: string;
  budget: string;
  features: string;
  women: string;
  clear: string;
  showOne: string;
  showMany: string;
}

interface FilterSheetProps {
  locale: Locale;
  /** The search path without a query. */
  base: string;
  /** Params the sheet keeps as they are (type, sort), already encoded. */
  keep: string;
  initial: SheetChoice;
  facets: Facet[];
  areas: SheetOption[];
  budgets: SheetOption[];
  features: SheetOption[];
  text: SheetText;
}

/** Phone filters: a bottom sheet that counts matches as you choose, then navigates once on "Show N places". */
export function FilterSheet({
  locale,
  base,
  keep,
  initial,
  facets,
  areas,
  budgets,
  features,
  text,
}: FilterSheetProps) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const [choice, setChoice] = useState(initial);

  const active =
    (initial.area ? 1 : 0) + (initial.max ? 1 : 0) + (initial.women ? 1 : 0) + initial.has.length;
  const count = countMatches(facets, choice);
  const showLabel =
    count === 1 ? text.showOne : fill(text.showMany, { n: formatNumber(count, locale) });

  const open = () => {
    setChoice(initial);
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();
  const show = (event: FormEvent) => {
    event.preventDefault();
    close();
    router.push(sheetHref(base, keep, choice));
  };
  const toggleFeature = (feature: string) =>
    setChoice((c) => ({
      ...c,
      has: c.has.includes(feature) ? c.has.filter((f) => f !== feature) : [...c.has, feature],
    }));

  return (
    <>
      <button
        ref={trigger}
        type="button"
        onClick={open}
        aria-haspopup="dialog"
        className={cn(chipBase, chipState(active > 0), 'h-11 md:hidden')}
      >
        <SlidersHorizontal aria-hidden="true" className="size-4" strokeWidth={1.75} />
        {text.open}
        {active > 0 && (
          <>
            <span
              aria-hidden="true"
              className="inline-grid size-5 place-items-center rounded-full bg-navy text-xs text-canvas tabular-nums"
            >
              {formatNumber(active, locale)}
            </span>
            <span className="sr-only">{`, ${fill(text.active, { n: formatNumber(active, locale) })}`}</span>
          </>
        )}
      </button>

      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        onClose={() => trigger.current?.focus({ preventScroll: true })}
        onClick={(event) => event.target === event.currentTarget && close()}
        className={cn(
          styles.modal,
          'mt-auto w-full max-w-none overflow-hidden rounded-t-lg bg-surface text-ink shadow-float md:hidden',
          'transition-transform duration-320 ease-soft starting:open:translate-y-full',
          'backdrop:bg-ink/40 backdrop:transition-opacity backdrop:duration-200 starting:open:backdrop:opacity-0',
        )}
      >
        <form onSubmit={show} className="flex max-h-[85dvh] flex-col">
          <header className="flex items-center justify-between border-b border-line py-1.5 pr-2 pl-4">
            <h2 id={titleId} className="text-lg font-medium">
              {text.open}
            </h2>
            <button
              type="button"
              onClick={close}
              aria-label={text.close}
              className="inline-grid size-11 place-items-center rounded-full hover:bg-subtle"
            >
              <X aria-hidden="true" className="size-5" strokeWidth={1.5} />
            </button>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-2 pb-6">
            <Group legend={text.area}>
              {areas.map((option) => (
                <Choice
                  key={option.value || 'all'}
                  type="radio"
                  name="area"
                  checked={choice.area === option.value}
                  onChange={() => setChoice((c) => ({ ...c, area: option.value }))}
                >
                  {option.label}
                </Choice>
              ))}
            </Group>
            <Group legend={text.budget}>
              {budgets.map((option) => (
                <Choice
                  key={option.value || 'any'}
                  type="radio"
                  name="max"
                  checked={choice.max === option.value}
                  onChange={() => setChoice((c) => ({ ...c, max: option.value }))}
                >
                  {option.label}
                </Choice>
              ))}
            </Group>
            <Group legend={text.features}>
              <Choice
                type="checkbox"
                name="women"
                checked={choice.women}
                onChange={() => setChoice((c) => ({ ...c, women: !c.women }))}
              >
                {text.women}
              </Choice>
              {features.map((option) => (
                <Choice
                  key={option.value}
                  type="checkbox"
                  name="has"
                  checked={choice.has.includes(option.value)}
                  onChange={() => toggleFeature(option.value)}
                >
                  {option.label}
                </Choice>
              ))}
            </Group>
          </div>

          <footer className="flex items-center gap-3 border-t border-line px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={() => setChoice(noChoice)}
              className="h-11 shrink-0 px-2 text-sm font-medium underline underline-offset-4"
            >
              {text.clear}
            </button>
            <button
              type="submit"
              className="h-12 min-w-0 flex-1 rounded-full bg-ink px-5 text-sm font-medium text-canvas"
            >
              <span aria-live="polite">{showLabel}</span>
            </button>
          </footer>
        </form>
      </dialog>
    </>
  );
}

function Group({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="mt-5">
      <legend className="text-sm text-muted">{legend}</legend>
      <div className="mt-2.5 flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

interface ChoiceProps {
  type: 'radio' | 'checkbox';
  name: string;
  checked: boolean;
  onChange: () => void;
  children: ReactNode;
}

function Choice({ type, name, checked, onChange, children }: ChoiceProps) {
  return (
    <label
      className={cn(
        chipBase,
        chipState(checked),
        'h-11 cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-navy',
      )}
    >
      <input type={type} name={name} checked={checked} onChange={onChange} className="sr-only" />
      {checked && <Check aria-hidden="true" className="size-4" strokeWidth={2} />}
      {children}
    </label>
  );
}
