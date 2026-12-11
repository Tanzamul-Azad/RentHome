'use client';

import { useId, useLayoutEffect, useRef, useState, type InputHTMLAttributes, type ReactNode, type Ref } from 'react';
import { CircleAlert, Eye, EyeOff } from 'lucide-react';
import { toLatinDigits } from '@renthome/i18n/format';
import { cn } from './cn';

/** Text boxes: 48 px tall, 16 px text so iPhones do not zoom, a maroon border when invalid. */
export const inputStyles =
  'h-12 w-full rounded-xs border border-line-strong bg-surface px-3 text-base text-ink placeholder:text-muted/70 focus:border-navy focus:outline-none aria-invalid:border-accent';

export interface FieldIds {
  id: string;
  'aria-describedby'?: string | undefined;
  'aria-invalid'?: true | undefined;
}

interface MessageProps {
  id: string;
  error?: string | null | undefined;
  hint?: ReactNode;
  /** Read before the error by screen readers ("Error:"), so it is not colour alone. */
  errorPrefix: string;
}

/** The line under a field: the hint, or the error in its place with an icon. */
export function FieldMessage({ id, error, hint, errorPrefix }: MessageProps) {
  if (error) {
    return (
      <p id={`${id}-msg`} className="mt-2 flex gap-1.5 text-sm text-accent">
        <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={2} />
        <span>
          <span className="sr-only">{errorPrefix} </span>
          {error}
        </span>
      </p>
    );
  }
  if (!hint) return null;
  return (
    <p id={`${id}-msg`} className="mt-2 text-[13px] text-muted">
      {hint}
    </p>
  );
}

interface FieldProps {
  /** Set it when an ErrorSummary links here; otherwise one is made. */
  id?: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  errorPrefix: string;
  /** Shown after the label for optional fields ("optional"). Required fields carry no mark. */
  optional?: string;
  className?: string;
  children: (ids: FieldIds) => ReactNode;
}

/** A labelled control with its hint or error. The child receives the ids to wire up. */
export function Field({ id: given, label, hint, error, errorPrefix, optional, className, children }: FieldProps) {
  const made = useId();
  const id = given ?? made;
  const described = error || hint ? `${id}-msg` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="text-[15px] font-medium">
        {label}
        {optional && <span className="ml-1.5 font-normal text-muted">({optional})</span>}
      </label>
      <div className="mt-2">
        {children({
          id,
          'aria-describedby': described,
          'aria-invalid': error ? true : undefined,
        })}
      </div>
      <FieldMessage id={id} error={error} hint={hint} errorPrefix={errorPrefix} />
    </div>
  );
}

interface FieldSetProps {
  id?: string;
  legend: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  errorPrefix: string;
  optional?: string;
  className?: string;
  children: ReactNode;
}

/** A group of choices (cards, chips, check rows) under one question. */
export function FieldSet({ id: given, legend, hint, error, errorPrefix, optional, className, children }: FieldSetProps) {
  const made = useId();
  const id = given ?? made;
  return (
    <fieldset
      id={id}
      aria-describedby={error || hint ? `${id}-msg` : undefined}
      aria-invalid={error ? true : undefined}
      className={className}
    >
      <legend className="text-[15px] font-medium">
        {legend}
        {optional && <span className="ml-1.5 font-normal text-muted">({optional})</span>}
      </legend>
      <div className="mt-3">{children}</div>
      <FieldMessage id={id} error={error} hint={hint} errorPrefix={errorPrefix} />
    </fieldset>
  );
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> };

export function TextInput({ className, ...props }: InputProps) {
  return <input className={cn(inputStyles, className)} {...props} />;
}

interface PasswordInputProps extends Omit<InputProps, 'type'> {
  showLabel: string;
  hideLabel: string;
}

/** A password box with a show/hide button inside it. */
export function PasswordInput({ showLabel, hideLabel, className, ...props }: PasswordInputProps) {
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <div className="relative">
      <input
        type={shown ? 'text' : 'password'}
        className={cn(inputStyles, 'pr-12', className)}
        {...props}
      />
      <button
        type="button"
        onClick={() => setShown((value) => !value)}
        aria-label={shown ? hideLabel : showLabel}
        aria-pressed={shown}
        className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-r-xs text-muted hover:text-ink"
      >
        <Icon aria-hidden="true" className="size-5" strokeWidth={1.75} />
      </button>
    </div>
  );
}

/** Bangladesh mobile numbers: 11 digits from 013 to 019. Bangla digits, spaces, dashes and +88 are fine. */
export function normalisePhone(text: string): string | null {
  const local = toLatinDigits(text)
    .replace(/[\s-]/g, '')
    .replace(/^\+?88(?=01)/, '');
  return /^01[3-9]\d{8}$/.test(local) ? local : null;
}

/** "01712345678" → "017 1234 5678", grouped as Bangladeshis read numbers aloud. */
export function groupPhone(digits: string): string {
  return [digits.slice(0, 3), digits.slice(3, 7), digits.slice(7, 11)].filter(Boolean).join(' ');
}

interface PhoneInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> {
  value: string;
  /** Receives Latin digits only (at most 11), whatever the person typed or pasted. */
  onValueChange: (digits: string) => void;
  ref?: Ref<HTMLInputElement>;
}

/** Latin digits only, without a +88 / 88 / 880 prefix, at most 11. */
export const phoneDigits = (text: string) =>
  toLatinDigits(text)
    .replace(/\D/g, '')
    .replace(/^880?(?=1)/, '0')
    .replace(/^88(?=01)/, '')
    .slice(0, 11);

/** A mobile number box with a fixed +88 in front, grouping the digits as they are typed. */
export function PhoneInput({ value, onValueChange, className, ref, ...props }: PhoneInputProps) {
  const own = useRef<HTMLInputElement | null>(null);

  // On a slow connection people start typing before the page's scripts run. That text is in the
  // box but not in state yet, and the next render would wipe it: hand it over once, on mount.
  useLayoutEffect(() => {
    const typed = own.current?.value ?? '';
    if (typed && !value) onValueChange(phoneDigits(typed));
    // Only on mount: later changes arrive through onChange.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="relative">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 flex items-center border-r border-line pr-3 pl-3 text-base text-muted tabular-nums"
      >
        +88
      </span>
      <input
        ref={(node) => {
          own.current = node;
          if (typeof ref === 'function') ref(node);
          else if (ref) ref.current = node;
        }}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        value={groupPhone(value)}
        onChange={(event) => onValueChange(phoneDigits(event.target.value))}
        className={cn(inputStyles, 'pl-16 tracking-wide tabular-nums', className)}
        {...props}
      />
    </div>
  );
}
