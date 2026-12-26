'use client';

import { OTPInput, type SlotProps } from 'input-otp';
import { toLatinDigits } from '@findspace/i18n/format';
import { cn } from './cn';

interface OtpInputProps {
  value: string;
  onChange: (code: string) => void;
  /** Runs once all digits are in (the form submits itself). */
  onComplete?: (code: string) => void;
  length?: number;
  invalid?: boolean;
  disabled?: boolean;
  /** Focus on arrival, so the keyboard (and SMS autofill) opens at once. */
  autoFocus?: boolean;
  id?: string;
  'aria-describedby'?: string;
  label: string;
}

/** Latin or Bangla digits, so a code typed on a Bangla keyboard still works. */
const digits = '^[0-9০-৯]+$';

/**
 * One real input drawn as boxes: Android and iOS fill it from the SMS (one-time-code), a pasted
 * code lands in every box at once, and screen readers hear a single field.
 */
export function OtpInput({
  value,
  onChange,
  onComplete,
  length = 6,
  invalid = false,
  disabled = false,
  label,
  ...aria
}: OtpInputProps) {
  return (
    <OTPInput
      value={value}
      onChange={(next) => onChange(toLatinDigits(next))}
      onComplete={(code: string) => onComplete?.(toLatinDigits(code))}
      pasteTransformer={(pasted) => toLatinDigits(pasted).replace(/\D/g, '')}
      maxLength={length}
      pattern={digits}
      inputMode="numeric"
      autoComplete="one-time-code"
      disabled={disabled}
      aria-label={label}
      aria-invalid={invalid || undefined}
      containerClassName="flex items-center gap-1.5 has-disabled:opacity-60 sm:gap-2"
      {...aria}
      render={({ slots }) => (
        <>
          {slots.map((slot, index) => (
            <Slot key={index} {...slot} invalid={invalid} />
          ))}
        </>
      )}
    />
  );
}

function Slot({ char, isActive, hasFakeCaret, invalid }: SlotProps & { invalid: boolean }) {
  return (
    <div
      className={cn(
        // 48 px boxes that give way on narrow phones (360 px), so six never push past the card.
        'relative grid h-14 max-w-12 min-w-0 flex-1 place-items-center rounded-sm border bg-surface text-2xl tabular-nums sm:max-w-13',
        isActive
          ? 'border-navy outline-2 outline-offset-1 outline-navy'
          : invalid
            ? 'border-accent'
            : 'border-line-strong',
      )}
    >
      {char}
      {hasFakeCaret && (
        <span aria-hidden="true" className="absolute inset-y-3.5 w-px animate-pulse bg-ink" />
      )}
    </div>
  );
}
