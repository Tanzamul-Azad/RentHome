'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useId, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import type { BlockId, Category, Feature } from '@renthome/contracts';
import { costOf } from '@renthome/contracts/cost';
import { fill, formatNumber, formatTaka } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import { cn } from '@renthome/ui/cn';
import type { Dictionary } from '@/i18n/dictionary';
import { isStarted, parseAmount, saveDraft, useDraft, type Draft } from './draft';

export const steps = ['place', 'cost', 'review'] as const;
export type Step = (typeof steps)[number];

export interface BlockOption {
  id: BlockId;
  name: string;
  area: string;
}

export interface ListText {
  list: Dictionary['list'];
  categories: Record<Category, string>;
  features: Record<Feature, string>;
  gender: Dictionary['listing']['gender'];
  perMonth: string;
  perMonthOnly: string;
  unknown: string;
  /** "from {amount}", for a total with an unknown part. */
  from: string;
}

interface StepProps {
  locale: Locale;
  t: ListText;
  blocks: BlockOption[];
}

const categories: Category[] = ['seat', 'room', 'mess', 'flat'];
const features: Feature[] = ['gas_line', 'ips', 'lift', 'meals', 'wifi'];
const genders = ['female', 'male', 'any'] as const;

const choice =
  'relative inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-medium has-[:checked]:border-navy has-[:checked]:bg-surface has-[:checked]:text-navy has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-navy border-transparent bg-subtle hover:border-line-strong';
const primaryButton =
  'inline-flex h-12 items-center justify-center rounded-sm bg-navy px-6 text-[15px] font-medium text-canvas hover:bg-ink';
const secondaryButton =
  'inline-flex h-12 items-center justify-center rounded-sm border border-line-strong px-6 text-[15px] font-medium hover:border-ink';
const input =
  'h-12 w-full rounded-xs border border-line-strong bg-surface px-3 text-base tabular-nums focus:border-navy focus:outline-none aria-invalid:border-accent';

/** True once the browser has read the saved draft (after hydration). */
function useHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

function Progress({ step, t, locale }: { step: Step; t: ListText; locale: Locale }) {
  const index = steps.indexOf(step);
  return (
    <div className="mb-10">
      <p className="text-sm text-muted">
        {fill(t.list.progress, {
          n: formatNumber(index + 1, locale),
          total: formatNumber(steps.length, locale),
        })}
      </p>
      <h1 className="mt-1 text-[2rem] leading-tight tracking-[-0.02em]">
        {t.list.stepNames[step]}
      </h1>
      <ol className="mt-5 grid grid-cols-3 gap-2" aria-label={t.list.metaTitle}>
        {steps.map((name, i) => (
          <li key={name}>
            <span className={cn('block h-1 rounded-full', i <= index ? 'bg-navy' : 'bg-line')} />
            <span
              className={cn('mt-2 block text-[13px]', i === index ? 'text-ink' : 'text-muted')}
              aria-current={i === index ? 'step' : undefined}
            >
              {t.list.stepNames[name]}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Field({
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
      className="border-t border-line pt-6"
      aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
    >
      <legend className="float-left w-full text-lg">{legend}</legend>
      {hint && (
        <p id={`${id}-hint`} className="clear-left pt-1 text-sm text-muted">
          {hint}
        </p>
      )}
      <div className="clear-left flex flex-wrap gap-2 pt-4">{children}</div>
      {error && (
        <p id={`${id}-error`} className="mt-3 text-sm text-accent">
          {error}
        </p>
      )}
    </fieldset>
  );
}

function Radio<T extends string>({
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
      {checked && <Check aria-hidden="true" className="size-4" strokeWidth={2} />}
      {children}
    </label>
  );
}

/** Step 1: type, block, who it is for, floor and features. */
export function PlaceStep({ locale, t, blocks }: StepProps) {
  const draft = useDraft();
  const router = useRouter();
  const [tried, setTried] = useState(false);
  const p = t.list.place;
  const missing = (value: unknown) => (tried && value === null ? t.list.required : null);
  const areas = Map.groupBy(blocks, (block) => block.area);

  const next = () => {
    setTried(true);
    if (draft.category && draft.block && draft.gender) {
      router.push(`/${locale}/list/cost`, { transitionTypes: ['nav-forward'] });
    } else {
      document.querySelector<HTMLElement>('[aria-describedby$="-error"] input')?.focus();
    }
  };

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        next();
      }}
    >
      <Progress step="place" t={t} locale={locale} />
      <div className="flex flex-col gap-10">
        <Field legend={p.category} error={missing(draft.category)}>
          {categories.map((value) => (
            <Radio
              key={value}
              name="category"
              value={value}
              checked={draft.category === value}
              onChange={(category) => saveDraft({ category })}
            >
              {t.categories[value]}
            </Radio>
          ))}
        </Field>
        <Field legend={p.block} hint={p.blockHint} error={missing(draft.block)}>
          {[...areas].map(([area, options]) => (
            <div key={area} className="w-full">
              <p className="mb-2 text-[13px] text-muted">{area}</p>
              <div className="flex flex-wrap gap-2">
                {options.map((option) => (
                  <Radio
                    key={option.id}
                    name="block"
                    value={option.id}
                    checked={draft.block === option.id}
                    onChange={(block) => saveDraft({ block })}
                  >
                    {option.name}
                  </Radio>
                ))}
              </div>
            </div>
          ))}
        </Field>
        <Field legend={p.gender} error={missing(draft.gender)}>
          {genders.map((value) => (
            <Radio
              key={value}
              name="gender"
              value={value}
              checked={draft.gender === value}
              onChange={(gender) => saveDraft({ gender })}
            >
              {value === 'any' ? p.genderAny : t.gender[value]}
            </Radio>
          ))}
        </Field>
        <fieldset className="border-t border-line pt-6">
          <legend className="sr-only">{p.floor}</legend>
          <div className="grid max-w-md grid-cols-2 gap-4">
            <NumberField
              label={p.floor}
              value={draft.floor}
              onChange={(floor) => saveDraft({ floor })}
            />
            <NumberField
              label={p.floors}
              value={draft.floors}
              onChange={(floors) => saveDraft({ floors })}
            />
          </div>
        </fieldset>
        <Field legend={p.features}>
          {features.map((feature) => {
            const on = draft.features.includes(feature);
            return (
              <label key={feature} className={choice}>
                <input
                  type="checkbox"
                  checked={on}
                  onChange={() =>
                    saveDraft({
                      features: on
                        ? draft.features.filter((f) => f !== feature)
                        : [...draft.features, feature],
                    })
                  }
                  className="sr-only"
                />
                {on && <Check aria-hidden="true" className="size-4" strokeWidth={2} />}
                {t.features[feature]}
              </label>
            );
          })}
        </Field>
      </div>
      <StepActions back={{ href: `/${locale}/list`, label: t.list.back }} next={t.list.next} />
    </form>
  );
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="text-sm text-muted">
        {label}
      </label>
      <input
        id={id}
        inputMode="numeric"
        value={value ?? ''}
        onChange={(event) => {
          const parsed = parseAmount(event.target.value);
          if (parsed !== 'invalid' && (parsed === null || parsed < 100)) onChange(parsed);
        }}
        className={cn(input, 'mt-1')}
      />
    </div>
  );
}

function StepActions({ back, next }: { back: { href: string; label: string }; next: ReactNode }) {
  return (
    <div className="mt-12 flex items-center justify-between gap-4 border-t border-line pt-6">
      <Link href={back.href} transitionTypes={['nav-back']} className={secondaryButton}>
        {back.label}
      </Link>
      <button type="submit" className={primaryButton}>
        {next}
      </button>
    </div>
  );
}

const amountFields = [
  { key: 'rent', label: 'rent', required: true },
  { key: 'serviceCharge', label: 'service', required: false },
  { key: 'utilitiesEstimate', label: 'utilities', required: false },
  { key: 'advanceMonths', label: 'advance', required: false },
] as const;

/** Step 2: the money, with what renters will see as you type. */
export function CostStep(props: StepProps) {
  const hydrated = useHydrated();
  return <CostForm key={String(hydrated)} {...props} />;
}

function CostForm({ locale, t }: StepProps) {
  const draft = useDraft();
  const router = useRouter();
  const c = t.list.cost;
  const [text, setText] = useState(() =>
    Object.fromEntries(
      amountFields.map((field) => [field.key, draft[field.key]?.toString() ?? '']),
    ),
  );
  const [tried, setTried] = useState(false);
  const parsed = (key: (typeof amountFields)[number]['key']) => parseAmount(text[key] ?? '');
  const errorOf = (field: (typeof amountFields)[number]) => {
    const value = parsed(field.key);
    if (value === 'invalid') return t.list.amountInvalid;
    if (tried && field.required && value === null) return t.list.required;
    return null;
  };

  const submit = () => {
    setTried(true);
    if (amountFields.some((field) => parsed(field.key) === 'invalid') || parsed('rent') === null)
      return;
    router.push(`/${locale}/list/review`, { transitionTypes: ['nav-forward'] });
  };

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <Progress step="cost" t={t} locale={locale} />
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-16">
        <div className="flex flex-col gap-6">
          {amountFields.map((field) => {
            const error = errorOf(field);
            return (
              <AmountInput
                key={field.key}
                label={c[field.label]}
                hint={field.required ? undefined : c.unknownHint}
                error={error}
                taka={field.key !== 'advanceMonths'}
                value={text[field.key] ?? ''}
                onChange={(value) => {
                  setText((old) => ({ ...old, [field.key]: value }));
                  const amount = parseAmount(value);
                  if (amount !== 'invalid') saveDraft({ [field.key]: amount });
                }}
              />
            );
          })}
        </div>
        <CostPreview draft={draft} locale={locale} t={t} />
      </div>
      <StepActions
        back={{ href: `/${locale}/list/place`, label: t.list.back }}
        next={t.list.next}
      />
    </form>
  );
}

function AmountInput({
  label,
  hint,
  error,
  taka,
  value,
  onChange,
}: {
  label: string;
  hint: string | undefined;
  error: string | null;
  taka: boolean;
  value: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="max-w-sm">
      <label htmlFor={id} className="text-[15px]">
        {label}
      </label>
      <div className="relative mt-2">
        {taka && (
          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted">
            ৳
          </span>
        )}
        <input
          id={id}
          inputMode="numeric"
          autoComplete="off"
          value={value}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          onChange={(event) => onChange(event.target.value)}
          className={cn(input, taka && 'pl-7')}
        />
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-2 text-sm text-accent">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-2 text-[13px] text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

function CostPreview({ draft, locale, t }: { draft: Draft; locale: Locale; t: ListText }) {
  const c = t.list.cost;
  const cost = draft.rent === null ? null : costOf({ ...draft, rent: draft.rent });
  return (
    <aside
      aria-live="polite"
      className="self-start rounded-lg border border-line bg-surface p-6 lg:sticky lg:top-24"
    >
      <p className="text-sm text-muted">{c.preview}</p>
      <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
        <span className="text-[2.5rem] leading-none tracking-[-0.03em] tabular-nums">
          {cost
            ? cost.monthlyIsPartial
              ? fill(t.from, { amount: formatTaka(cost.monthly, locale) })
              : formatTaka(cost.monthly, locale)
            : '৳–'}
        </span>
        <span className="text-sm text-muted">
          {cost?.monthlyIsPartial ? t.perMonthOnly : c.perMonth}
        </span>
      </p>
      {cost?.monthlyIsPartial && <p className="mt-3 text-[13px] text-muted">{c.partial}</p>}
      <p className="mt-4 text-[15px] tabular-nums">
        {c.moveIn}: {cost?.moveIn != null ? formatTaka(cost.moveIn, locale) : t.unknown}
      </p>
    </aside>
  );
}

/** Step 3: everything entered, as renters will read it, then send. */
export function ReviewStep({ locale, t, blocks }: StepProps) {
  const draft = useDraft();
  const router = useRouter();
  const r = t.list.review;
  const missing = <span className="text-accent">{r.missing}</span>;
  const taka = (value: number | null) => (value === null ? t.unknown : formatTaka(value, locale));
  const block = blocks.find((option) => option.id === draft.block);
  const cost = draft.rent === null ? null : costOf({ ...draft, rent: draft.rent });
  const ready = draft.category && draft.block && draft.gender && draft.rent !== null;

  const sections = [
    {
      title: t.list.stepNames.place,
      href: `/${locale}/list/place`,
      rows: [
        [t.list.place.category, draft.category ? t.categories[draft.category] : missing],
        [t.list.place.block, block ? `${block.name}, ${block.area}` : missing],
        [
          t.list.place.gender,
          draft.gender
            ? draft.gender === 'any'
              ? t.list.place.genderAny
              : t.gender[draft.gender]
            : missing,
        ],
        [
          t.list.place.floor,
          draft.floor === null
            ? t.unknown
            : `${formatNumber(draft.floor, locale)}${draft.floors ? ` / ${formatNumber(draft.floors, locale)}` : ''}`,
        ],
        [
          t.list.place.features,
          draft.features.length ? draft.features.map((f) => t.features[f]).join(', ') : t.unknown,
        ],
      ],
    },
    {
      title: t.list.stepNames.cost,
      href: `/${locale}/list/cost`,
      rows: [
        [t.list.cost.rent, draft.rent === null ? missing : taka(draft.rent)],
        [t.list.cost.service, taka(draft.serviceCharge)],
        [t.list.cost.utilities, taka(draft.utilitiesEstimate)],
        [
          t.list.cost.advance,
          draft.advanceMonths === null ? t.unknown : formatNumber(draft.advanceMonths, locale),
        ],
        [
          t.list.cost.preview,
          cost
            ? cost.monthlyIsPartial
              ? `${fill(t.from, { amount: formatTaka(cost.monthly, locale) })} ${t.perMonthOnly}`
              : `${formatTaka(cost.monthly, locale)} ${t.perMonth}`
            : missing,
        ],
      ],
    },
  ] as const;

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (ready) router.push(`/${locale}/list/done`, { transitionTypes: ['nav-forward'] });
      }}
    >
      <Progress step="review" t={t} locale={locale} />
      <p className="-mt-6 text-lg text-muted">{r.title}</p>
      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-16">
        <div className="flex flex-col gap-10">
          {sections.map((section) => (
            <section key={section.title} className="border-t border-line pt-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg">{section.title}</h2>
                <Link
                  href={section.href}
                  transitionTypes={['nav-back']}
                  className="inline-flex min-h-11 items-center text-sm text-navy underline underline-offset-4"
                >
                  {r.edit}
                </Link>
              </div>
              <dl className="mt-3 flex flex-col gap-2 text-[15px]">
                {section.rows.map(([label, value]) => (
                  <div
                    key={label}
                    className="grid grid-cols-2 gap-4 md:grid-cols-[minmax(0,12rem)_1fr]"
                  >
                    <dt className="text-muted">{label}</dt>
                    <dd className="tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
        <aside className="self-start rounded-lg bg-subtle p-6">
          <h2 className="text-lg">{r.next}</h2>
          <ol className="mt-4 flex flex-col gap-3 text-[15px]">
            {[r.visit, r.live, t.list.intro.weekly].map((line, i) => (
              <li key={line} className="flex gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-surface text-[13px] tabular-nums">
                  {formatNumber(i + 1, locale)}
                </span>
                {line}
              </li>
            ))}
          </ol>
        </aside>
      </div>
      <p className="mt-10 text-sm text-muted">{r.notLive}</p>
      <div className="mt-4 flex items-center justify-between gap-4 border-t border-line pt-6">
        <Link
          href={`/${locale}/list/cost`}
          transitionTypes={['nav-back']}
          className={secondaryButton}
        >
          {t.list.back}
        </Link>
        <button
          type="submit"
          disabled={!ready}
          className={cn(primaryButton, 'disabled:bg-line-strong')}
        >
          {r.submit}
        </button>
      </div>
    </form>
  );
}

/** On the intro page: "Start", or "Continue your draft" when one is saved on this device. */
export function StartButton({
  locale,
  start,
  resume,
}: {
  locale: Locale;
  start: string;
  resume: string;
}) {
  const draft = useDraft();
  return (
    <Link
      href={`/${locale}/list/place`}
      transitionTypes={['nav-forward']}
      className={primaryButton}
    >
      {isStarted(draft) ? resume : start}
    </Link>
  );
}
