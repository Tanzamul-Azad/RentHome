'use client';

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { useRouter } from 'next/navigation';
import { Check, ChevronDown, X } from 'lucide-react';
import { fill, formatNumber } from '@findspace/i18n/format';
import { cn } from '@findspace/ui/cn';
import { chipBase, chipState } from './chip';
import type { FilterSheetProps, SheetOption } from './filter-sheet';
import styles from './modal.module.css';
import { noChoice, sheetHref } from './sheet-choice';
import { useMatchCount } from './use-match-count';

interface FilterSheetDialogProps extends FilterSheetProps {
  /** The button that opened the sheet; focus returns to it on close. */
  trigger: RefObject<HTMLButtonElement | null>;
}

/**
 * The sheet itself, loaded on first open (or when the phone is idle). It mounts fresh on every
 * open, so it always starts from the filters in the address, and opens as a modal at once.
 */
export default function FilterSheetDialog({
  locale,
  base,
  keep,
  initial,
  total: known,
  areas,
  nears,
  audiences,
  budgets,
  features,
  text,
  trigger,
}: FilterSheetDialogProps) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [choice, setChoice] = useState(initial);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  const href = sheetHref(base, keep, choice);
  const { total, waiting } = useMatchCount(href, known);
  const showLabel =
    total === null
      ? text.show
      : total === 1
        ? text.showOne
        : fill(text.showMany, { n: formatNumber(total, locale) });

  const close = () => dialog.current?.close();
  const show = (event: FormEvent) => {
    event.preventDefault();
    close();
    router.push(href);
  };
  const toggleFeature = (feature: string) =>
    setChoice((c) => ({
      ...c,
      has: c.has.includes(feature) ? c.has.filter((f) => f !== feature) : [...c.has, feature],
    }));

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onClose={() => trigger.current?.focus({ preventScroll: true })}
      onClick={(event) => event.target === event.currentTarget && close()}
      className={cn(
        styles.modal,
        'mt-auto w-full max-w-none overflow-hidden rounded-t-lg bg-surface text-ink shadow-float',
        'md:my-0 md:mr-0 md:ml-auto md:h-dvh md:max-h-none md:w-[26rem] md:rounded-none md:rounded-l-lg',
        'transition-transform duration-320 ease-soft starting:open:translate-y-full md:starting:open:translate-x-full md:starting:open:translate-y-0',
        'backdrop:bg-ink/40 backdrop:transition-opacity backdrop:duration-200 starting:open:backdrop:opacity-0',
      )}
    >
      <form onSubmit={show} className="flex max-h-[85dvh] flex-col md:h-full md:max-h-none">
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
          <Select
            label={text.area}
            options={[
              { value: '', label: choice.area.length > 0 ? text.addArea : text.anyArea },
              ...areas.filter(({ value }) => !choice.area.includes(value)),
            ]}
            value=""
            onChange={(area) => area && setChoice((c) => ({ ...c, area: [...c.area, area] }))}
          />
          {choice.area.length > 0 && (
            <ul className="mt-2.5 flex flex-wrap gap-2">
              {areas
                .filter(({ value }) => choice.area.includes(value))
                .map(({ value, label }) => (
                  <li key={value}>
                    <button
                      type="button"
                      aria-label={fill(text.removeFilter, { filter: label })}
                      onClick={() =>
                        setChoice((c) => ({ ...c, area: c.area.filter((one) => one !== value) }))
                      }
                      className={cn(chipBase, chipState(true), 'h-11 pr-3')}
                    >
                      {label}
                      <X aria-hidden="true" className="size-4" strokeWidth={2} />
                    </button>
                  </li>
                ))}
            </ul>
          )}
          <Select
            label={text.near}
            options={nears}
            value={choice.near}
            onChange={(near) => setChoice((c) => ({ ...c, near }))}
          />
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
          <Group legend={text.audience}>
            {audiences.map((option) => (
              <Choice
                key={option.value}
                type="radio"
                name="audience"
                checked={choice.audience === option.value}
                onChange={() => setChoice((c) => ({ ...c, audience: option.value }))}
              >
                {option.label}
              </Choice>
            ))}
          </Group>
          <label className="mt-5 block text-sm font-medium">
            {text.by}
            <input
              type="date"
              value={choice.by}
              onChange={(e) => setChoice({ ...choice, by: e.target.value })}
              className="mt-2 block h-12 w-full min-w-0 rounded-sm border border-line-strong px-3 text-base"
            />
          </label>
          <Group legend={text.features}>
            {features.map((option) => (
              <Choice
                key={option.value}
                type="checkbox"
                name="has"
                checked={choice.has.includes(option.value)}
                onChange={() => toggleFeature(option.value)}
              >
                {option.icon}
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
            <span aria-live="polite">
              <span
                key={showLabel}
                aria-busy={waiting}
                className={cn('motion-count inline-block', waiting && 'opacity-60')}
              >
                {showLabel}
              </span>
            </span>
          </button>
        </footer>
      </form>
    </dialog>
  );
}

function Group({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="mt-5">
      <legend className="text-sm font-medium">{legend}</legend>
      <div className="mt-2.5 flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

interface SelectProps {
  label: string;
  /** The first option, with an empty value, means "no filter". */
  options: SheetOption[];
  value: string;
  onChange: (value: string) => void;
}

/** One answer from a long list: the phone's own picker, with the chosen one always in view. */
function Select({ label, options, value, onChange }: SelectProps) {
  return (
    <label className="mt-5 block text-sm font-medium">
      {label}
      <span className="relative mt-2 block">
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className={cn(
            'h-12 w-full appearance-none rounded-sm border bg-surface pr-10 pl-3 text-base font-normal text-ellipsis',
            value ? 'border-navy text-navy' : 'border-line-strong text-ink',
          )}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute top-4 right-3 size-4 text-muted"
          strokeWidth={1.75}
        />
      </span>
    </label>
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
      {checked && <Check aria-hidden="true" className="motion-check size-4" strokeWidth={2} />}
      {children}
    </label>
  );
}
