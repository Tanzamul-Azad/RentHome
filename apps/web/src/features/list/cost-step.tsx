'use client';

import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';
import { costOf } from '@findspace/contracts/cost';
import { cn } from '@findspace/ui/cn';
import { formatTotal } from '../listing/format-total';
import { parseAmount, saveDraft, useDraft } from './draft';
import { placeName, PlacePreview } from './place-preview';
import { RentGuide } from './rent-guide';
import type { StepProps } from './step-types';
import { input, Progress, StepActions, StepColumns, useHydrated } from './step-parts';
import { usePlacePhotos } from './use-place-photos';

const monthlyFields = [
  { key: 'rent', label: 'rent', required: true },
  { key: 'serviceCharge', label: 'service', required: false },
  { key: 'utilitiesEstimate', label: 'utilities', required: false },
] as const;
const amountFields = [
  ...monthlyFields,
  { key: 'advanceMonths', label: 'advance', required: false },
] as const;
type AmountField = (typeof amountFields)[number];

/** Step 2: the money, filled in on the bill renters will see. */
export function CostStep(props: StepProps) {
  const hydrated = useHydrated();
  return <CostForm key={String(hydrated)} {...props} />;
}

function CostForm({ locale, t, blocks }: StepProps) {
  const draft = useDraft();
  const router = useRouter();
  const { photos } = usePlacePhotos(draft.placeId);
  const c = t.list.cost;
  const [text, setText] = useState(() =>
    Object.fromEntries(
      amountFields.map((field) => [field.key, draft[field.key]?.toString() ?? '']),
    ),
  );
  const [tried, setTried] = useState(false);
  const cost = draft.rent === null ? null : costOf({ ...draft, rent: draft.rent });

  const errorOf = (field: AmountField) => {
    const value = parseAmount(text[field.key] ?? '');
    if (value === 'invalid') return t.list.amountInvalid;
    if (field.required && (value === 0 || (tried && value === null))) return c.positive;
    if (field.key === 'advanceMonths' && value !== null && value > 99) return c.advanceError;
    return null;
  };

  const type = (field: AmountField, value: string) => {
    setText((old) => ({ ...old, [field.key]: value }));
    const amount = parseAmount(value);
    const valid =
      amount !== 'invalid' &&
      (!field.required || amount !== 0) &&
      (field.key !== 'advanceMonths' || !amount || amount <= 99);
    saveDraft({ [field.key]: valid ? amount : null });
  };

  const submit = (form: HTMLFormElement) => {
    setTried(true);
    const invalid = amountFields.find(
      (field) =>
        !!errorOf(field) || (field.required && parseAmount(text[field.key] ?? '') === null),
    );
    if (invalid) {
      form.querySelector<HTMLInputElement>(`input[name="${invalid.key}"]`)?.focus();
      return;
    }
    router.push(`/${locale}/list/review`, { transitionTypes: ['nav-forward'] });
  };

  const row = (field: AmountField) => (
    <BillRow
      key={field.key}
      name={field.key}
      label={c[field.label]}
      placeholder={field.required ? '' : c.notStated}
      error={errorOf(field)}
      taka={field.key !== 'advanceMonths'}
      value={text[field.key] ?? ''}
      onChange={(value) => type(field, value)}
    />
  );
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit(event.currentTarget);
      }}
    >
      <Progress step="cost" t={t} locale={locale} />
      <StepColumns aside={<PlacePreview photos={photos} blocks={blocks} locale={locale} t={t} />}>
        <section
          aria-labelledby="monthly-bill"
          className="rounded-xl border border-line bg-surface p-5 shadow-rest md:p-8"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
            <h2 id="monthly-bill" className="text-[1.375rem] leading-snug tracking-[-0.02em]">
              {c.bill}
            </h2>
            <p className="text-[15px] text-muted">{placeName(draft, blocks, t)}</p>
          </div>
          <p className="mt-2 max-w-prose text-[15px] text-muted">{c.unknownHint}</p>
          <div className="mt-5 divide-y divide-line border-t border-line">
            {monthlyFields.map(row)}
          </div>
          <Total label={t.list.cost.total} large>
            {cost ? formatTotal(cost.monthly, cost.monthlyIsPartial, locale, t.from) : '৳–'}
          </Total>
          {cost?.monthlyIsPartial && <p className="text-[15px] text-muted">{c.partial}</p>}
          <div className="mt-6 border-t border-dashed border-line-strong">
            {row(amountFields[3])}
          </div>
          <Total label={c.moveIn}>
            {cost?.moveIn != null
              ? formatTotal(cost.moveIn, cost.monthlyIsPartial, locale, t.from)
              : t.unknown}
          </Total>
        </section>
        <RentGuide
          category={draft.category}
          block={blocks.find((option) => option.id === draft.block)}
          monthly={cost && !cost.monthlyIsPartial ? cost.monthly : null}
          placeId={draft.placeId}
          locale={locale}
          t={t}
        />
        <StepActions back={{ href: `/${locale}/list/place`, label: t.list.back }}>
          {t.list.next}
        </StepActions>
      </StepColumns>
    </form>
  );
}

/** One line of the bill: what it is for, and the amount typed where it will stand. */
function BillRow({
  name,
  label,
  placeholder,
  error,
  taka,
  value,
  onChange,
}: {
  name: string;
  label: string;
  placeholder: string;
  error: string | null;
  taka: boolean;
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="py-3">
      <div className="grid grid-cols-[minmax(0,1fr)_10.5rem] items-center gap-4 sm:grid-cols-[minmax(0,1fr)_12rem]">
        <label htmlFor={id} className="text-[15px] md:text-base">
          {label}
        </label>
        <div className="relative">
          {taka && (
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted">
              ৳
            </span>
          )}
          <input
            id={id}
            name={name}
            inputMode="numeric"
            autoComplete="off"
            placeholder={placeholder}
            value={value}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            onChange={(event) => onChange(event.target.value)}
            className={cn(
              input,
              'text-right text-lg placeholder:text-sm sm:placeholder:text-[15px] placeholder:text-muted',
              taka && 'pl-7',
            )}
          />
        </div>
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-2 text-right text-[15px] text-accent">
          {error}
        </p>
      )}
    </div>
  );
}

function Total({
  label,
  large = false,
  children,
}: {
  label: string;
  large?: boolean;
  children: string;
}) {
  return (
    <p className="flex flex-wrap items-baseline justify-between gap-x-4 border-t border-ink py-4">
      <span className={large ? 'text-lg' : 'text-[15px] md:text-base'}>{label}</span>
      <output
        key={children}
        className={cn(
          'motion-value tabular-nums',
          large ? 'text-[2.5rem] leading-none tracking-[-0.03em]' : 'text-xl font-medium',
        )}
      >
        {children}
      </output>
    </p>
  );
}
