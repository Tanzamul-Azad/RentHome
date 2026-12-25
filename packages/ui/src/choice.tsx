import { useId, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import { cn } from './cn';

/*
 * Choice controls are native radio and checkbox inputs inside labels, styled by their :checked
 * state. They work before JavaScript loads, arrow keys move between radios, and Space toggles.
 */

export interface ChoiceOption<T extends string> {
  value: T;
  label: ReactNode;
  /** A second line under the label (cards only). */
  description?: ReactNode;
  /** A 20 px icon (cards only). */
  icon?: ReactNode;
}

interface ChoiceCardsProps<T extends string> {
  name: string;
  options: ChoiceOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  columns?: 1 | 2 | 3;
  invalid?: boolean;
}

/** One answer from a few, drawn as cards with an icon and an optional second line. */
export function ChoiceCards<T extends string>({
  name,
  options,
  value,
  onChange,
  columns = 2,
  invalid = false,
}: ChoiceCardsProps<T>) {
  const base = useId();
  return (
    <div
      className={cn(
        'grid gap-2.5',
        columns === 2 && 'sm:grid-cols-2',
        columns === 3 && 'sm:grid-cols-3',
      )}
    >
      {options.map((option) => (
        <label
          key={option.value}
          className={cn(
            'relative flex min-h-14 cursor-pointer items-start gap-3 rounded-md border bg-surface px-4 py-3.5',
            'has-checked:border-navy has-checked:bg-tint-sky has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-navy',
            invalid ? 'border-accent/60' : 'border-line-strong hover:border-ink',
          )}
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
            aria-labelledby={`${base}-${option.value}`}
            aria-describedby={option.description ? `${base}-${option.value}-d` : undefined}
            className="peer sr-only"
          />
          {option.icon && (
            <span aria-hidden="true" className="mt-0.5 text-navy [&_svg]:size-5">
              {option.icon}
            </span>
          )}
          <span className="flex-1">
            <span id={`${base}-${option.value}`} className="block text-[15px] font-medium">
              {option.label}
            </span>
            {option.description && (
              <span
                id={`${base}-${option.value}-d`}
                className="mt-0.5 block text-[13px] text-muted"
              >
                {option.description}
              </span>
            )}
          </span>
          <span
            aria-hidden="true"
            className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border border-line-strong peer-checked:border-navy peer-checked:bg-navy"
          >
            {value === option.value && <span className="size-2 rounded-full bg-canvas" />}
          </span>
        </label>
      ))}
    </div>
  );
}

interface ChoiceChipsProps<T extends string> {
  name: string;
  options: ChoiceOption<T>[];
  /** Several answers (checkboxes) or one (radios). */
  multiple?: boolean;
  value: T[];
  onChange: (value: T[]) => void;
}

/** Short answers as pills: areas, types, budgets. */
export function ChoiceChips<T extends string>({
  name,
  options,
  multiple = false,
  value,
  onChange,
}: ChoiceChipsProps<T>) {
  const toggle = (option: T) => {
    if (!multiple) return onChange([option]);
    onChange(value.includes(option) ? value.filter((v) => v !== option) : [...value, option]);
  };
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const checked = value.includes(option.value);
        return (
          <label
            key={option.value}
            className={cn(
              'inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-[15px]',
              'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-navy',
              checked
                ? 'border-navy bg-navy text-canvas'
                : 'border-line-strong bg-surface hover:border-ink',
            )}
          >
            <input
              type={multiple ? 'checkbox' : 'radio'}
              name={name}
              value={option.value}
              checked={checked}
              onChange={() => toggle(option.value)}
              className="sr-only"
            />
            {checked && multiple && (
              <Check aria-hidden="true" className="-ml-1 size-4" strokeWidth={2.2} />
            )}
            {option.label}
          </label>
        );
      })}
    </div>
  );
}

interface CheckRowProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
  invalid?: boolean;
  describedBy?: string;
}

/** A checkbox with a sentence beside it (consents, alert choices). The whole row is the target. */
export function CheckRow({
  checked,
  onChange,
  children,
  invalid = false,
  describedBy,
}: CheckRowProps) {
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-3 py-1.5 text-[15px]">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className={cn(
          'mt-0.5 grid size-5 shrink-0 place-items-center rounded-[5px] border bg-surface text-canvas',
          // The tick shows only when checked; unchecked, its off-white ghost was faintly visible.
          '[&_svg]:invisible peer-checked:border-navy peer-checked:bg-navy peer-checked:[&_svg]:visible peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-navy',
          invalid ? 'border-accent' : 'border-line-strong',
        )}
      >
        <Check className="size-3.5" strokeWidth={3} />
      </span>
      <span>{children}</span>
    </label>
  );
}
