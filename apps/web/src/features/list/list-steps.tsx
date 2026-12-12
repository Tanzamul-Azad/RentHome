'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  lazy,
  Suspense,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { Check } from 'lucide-react';
import type { BlockId, Category, Feature } from '@renthome/contracts';
import { costOf } from '@renthome/contracts/cost';
import { fill, formatNumber, formatTaka } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import { cn } from '@renthome/ui/cn';
import type { Dictionary } from '@/i18n/dictionary';
import { PhotoGuide } from './photo-guide';
import { formatTotal } from '../listing/format-total';
import {
  isStarted,
  parseAmount,
  saveDraft,
  useDraft,
  useMemoryOnlyDraft,
  type Draft,
  type ExtraOption,
} from './draft';

const ReviewDetails = lazy(() => import('./review-details'));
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
  const draft = useDraft();
  const started = isStarted(draft);
  useEffect(() => {
    if (started && draft.resume !== step) saveDraft({ resume: step });
  }, [draft.resume, started, step]);
  const memoryOnly = useMemoryOnlyDraft();
  return (
    <div className="mb-10">
      <div className="rounded-lg border border-line bg-tint-sky px-5 py-4 md:px-8 md:py-6">
        <p className="text-sm text-muted">
          {fill(t.list.progress, {
            n: formatNumber(index + 1, locale),
            total: formatNumber(steps.length, locale),
          })}
        </p>
        <h1 className="title-reveal mt-1 text-[2rem] leading-tight tracking-[-0.02em]">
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
                {i < index ? (
                  <Link
                    href={`/${locale}/list/${name}${step === 'review' ? '?edit=review' : ''}`}
                    transitionTypes={['nav-back']}
                    className="inline-flex min-h-11 items-center gap-1 text-navy underline underline-offset-4"
                  >
                    <Check className="motion-check size-4" aria-hidden="true" />
                    {t.list.stepNames[name]}
                  </Link>
                ) : (
                  <span className="inline-flex min-h-11 items-center">
                    {t.list.stepNames[name]}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ol>
      </div>
      {started && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 text-sm">
          {!memoryOnly && (
            <span className="inline-flex items-center gap-2 text-navy">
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
      {memoryOnly && (
        <p role="status" className="mt-3 text-sm text-accent">
          {t.list.memoryOnly}
        </p>
      )}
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
      {checked && <Check aria-hidden="true" className="motion-check size-4" strokeWidth={2} />}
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
  const floorInvalid =
    draft.floors !== null &&
    (draft.floors < 1 || (draft.floor !== null && draft.floor > draft.floors));
  const optionChips = (keys: ExtraOption[]) =>
    keys.map((key) => {
      const selected = draft.options.includes(key);
      return (
        <label className={choice} key={key}>
          <input
            type="checkbox"
            className="sr-only"
            checked={selected}
            onChange={() =>
              saveDraft({
                options: selected
                  ? draft.options.filter((v) => v !== key)
                  : [...draft.options, key],
              })
            }
          />
          {selected && <Check className="motion-check size-4" aria-hidden="true" />}
          {p[key]}
        </label>
      );
    });
  const areas = [...new Set(blocks.map((block) => block.area))];

  const next = (form: HTMLFormElement) => {
    setTried(true);
    if (draft.category && draft.block && draft.gender) {
      if (floorInvalid) {
        form.querySelector<HTMLInputElement>('[name=floors]')?.focus();
        return;
      }
      const nextStep =
        new URLSearchParams(location.search).get('edit') === 'review' ? 'review' : 'cost';
      router.push(`/${locale}/list/${nextStep}`, { transitionTypes: ['nav-forward'] });
    } else {
      const missingField = !draft.category ? 'category' : !draft.block ? 'block' : 'gender';
      form.querySelector<HTMLInputElement>(`input[name="${missingField}"]`)?.focus();
    }
  };

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        next(event.currentTarget);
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
          {areas.map((area) => (
            <div key={area} className="w-full">
              <p className="mb-2 text-[13px] text-muted">{area}</p>
              <div className="flex flex-wrap gap-2">
                {blocks
                  .filter((option) => option.area === area)
                  .map((option) => (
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
        <fieldset className="border-t border-line pt-6">
          <legend className="sr-only">{p.floor}</legend>
          <div className="grid max-w-md grid-cols-2 gap-4">
            <NumberField
              label={p.floor}
              value={draft.floor}
              onChange={(floor) => saveDraft({ floor })}
            />
            <NumberField
              name="floors"
              invalid={floorInvalid}
              label={p.floors}
              value={draft.floors}
              onChange={(floors) => saveDraft({ floors })}
            />
          </div>
          {floorInvalid && (
            <p id="floor-error" role="alert" className="mt-2 text-sm text-accent">
              {p.floorError}
            </p>
          )}
        </fieldset>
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
        <Field legend={p.residents}>{optionChips(['student', 'worker', 'family'])}</Field>
        <Field legend={p.rules}>
          {optionChips(['smoke', 'guests'])}
          <label className="mt-2 block w-full max-w-xs text-sm">
            {p.gate}
            <input
              className={cn(input, 'mt-1')}
              type="time"
              value={draft.gate}
              onChange={(e) => saveDraft({ gate: e.target.value })}
            />
          </label>
        </Field>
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
                {on && <Check aria-hidden="true" className="motion-check size-4" strokeWidth={2} />}
                {t.features[feature]}
              </label>
            );
          })}
          {optionChips(['water', 'guard', 'parking', 'roof'])}
        </Field>
      </div>
      <details className="motion-reveal mt-6 rounded-md bg-tint-sky px-5 open:pb-5">
        <summary className="min-h-12 cursor-pointer py-3 font-medium text-navy">
          {t.list.photos.title}
        </summary>
        <PhotoGuide photos={t.list.photos} compact />
      </details>
      <StepActions back={{ href: `/${locale}/list`, label: t.list.back }} next={t.list.next} />
    </form>
  );
}

function NumberField({
  name,
  invalid,
  label,
  value,
  onChange,
}: {
  name?: string;
  invalid?: boolean;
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
        name={name}
        aria-invalid={invalid}
        aria-describedby={invalid ? 'floor-error' : undefined}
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
    if (field.required && (value === 0 || (tried && value === null))) return c.positive;
    if (field.key === 'advanceMonths' && value !== null && value > 99) return c.advanceError;
    return null;
  };

  const submit = (form: HTMLFormElement) => {
    setTried(true);
    const invalid = amountFields.find((field) => {
      const value = parsed(field.key);
      return !!errorOf(field) || (field.required && value === null);
    });
    if (invalid) {
      form.querySelector<HTMLInputElement>(`input[name="${invalid.key}"]`)?.focus();
      return;
    }
    router.push(`/${locale}/list/review`, { transitionTypes: ['nav-forward'] });
  };

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit(event.currentTarget);
      }}
    >
      <Progress step="cost" t={t} locale={locale} />
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-16">
        <div className="flex flex-col gap-6">
          {amountFields.map((field) => {
            const error = errorOf(field);
            return (
              <div key={field.key}>
                <AmountInput
                  name={field.key}
                  label={c[field.label]}
                  hint={field.required ? undefined : c.unknownHint}
                  error={error}
                  taka={field.key !== 'advanceMonths'}
                  value={text[field.key] ?? ''}
                  onChange={(value) => {
                    setText((old) => ({ ...old, [field.key]: value }));
                    const amount = parseAmount(value);
                    const valid =
                      amount !== 'invalid' &&
                      (!field.required || amount !== 0) &&
                      (field.key !== 'advanceMonths' || !amount || amount <= 99);
                    saveDraft({ [field.key]: valid ? amount : null });
                  }}
                />
                {!field.required && (
                  <button
                    type="button"
                    className="inline-flex min-h-11 items-center gap-2 text-sm text-navy underline underline-offset-4"
                    onClick={() => {
                      setText((old) => ({ ...old, [field.key]: '' }));
                      saveDraft({ [field.key]: null });
                    }}
                  >
                    {!text[field.key] && (
                      <Check className="motion-check size-4" aria-hidden="true" />
                    )}
                    {c.unknown}
                  </button>
                )}
              </div>
            );
          })}
        </div>
        {amountFields.some((field) => !!errorOf(field)) ? (
          <p className="self-start rounded-md bg-tint-warm p-5 text-accent" role="alert">
            {c.invalid}
          </p>
        ) : (
          <CostPreview draft={draft} locale={locale} t={t} />
        )}
      </div>
      <StepActions
        back={{ href: `/${locale}/list/place`, label: t.list.back }}
        next={t.list.next}
      />
    </form>
  );
}

function AmountInput({
  name,
  label,
  hint,
  error,
  taka,
  value,
  onChange,
}: {
  name: string;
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
          name={name}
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
      className="self-start rounded-lg border border-line border-t-4 border-t-navy bg-surface p-6 shadow-rest lg:sticky lg:top-24"
    >
      <p className="text-sm text-muted">{c.preview}</p>
      <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
        <span
          key={cost?.monthly}
          className="motion-value text-[2.5rem] leading-none tracking-[-0.03em] tabular-nums break-words"
        >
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
      <dl className="mt-5 border-t border-dashed border-line-strong pt-4 text-[15px]">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <dt className="text-muted">{c.moveIn}</dt>
          <dd key={cost?.moveIn} className="motion-value font-medium tabular-nums">
            {cost?.moveIn != null
              ? formatTotal(cost.moveIn, cost.monthlyIsPartial, locale, t.from)
              : t.unknown}
          </dd>
        </div>
      </dl>
    </aside>
  );
}

export function DraftResult({ locale, t }: Pick<StepProps, 'locale' | 't'>) {
  const draft = useDraft();
  const hydrated = useHydrated();
  const memoryOnly = useMemoryOnlyDraft();
  const done = t.list.done;
  const started = isStarted(draft);
  const title = started && !memoryOnly ? done.title : done.draft;
  return (
    <div className="mx-auto my-10 grid max-w-5xl gap-8 rounded-xl bg-tint-sky p-6 md:my-16 md:p-10 lg:grid-cols-[1fr_20rem]">
      <div>
        <h1 className="text-[2.5rem] leading-tight tracking-[-0.03em]">
          {hydrated ? title : done.draft}
        </h1>
        <p className="mt-4 max-w-prose text-lg text-muted">
          {memoryOnly ? t.list.memoryOnly : done.body}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href={`/${locale}/list/${started ? 'review' : 'place'}`} className={primaryButton}>
            {started ? t.list.review.edit : t.list.intro.start}
          </Link>
          <Link href={`/${locale}/search`} className={secondaryButton}>
            {done.search}
          </Link>
        </div>
      </div>
      {started && <CostPreview draft={draft} locale={locale} t={t} />}
    </div>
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
  const validPlace =
    draft.category &&
    block &&
    draft.gender &&
    (draft.floors === null ||
      (draft.floors > 0 && (draft.floor === null || draft.floor <= draft.floors)));
  const validCost =
    draft.rent !== null &&
    draft.rent > 0 &&
    (draft.advanceMonths === null || draft.advanceMonths <= 99);
  const ready = validPlace && validCost;
  const [attempt, setAttempt] = useState(0);
  const alert = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (attempt) alert.current?.focus();
  }, [attempt]);

  const sections = [
    {
      title: t.list.stepNames.place,
      href: `/${locale}/list/place?edit=review`,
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
          [
            ...draft.features.map((key) => t.features[key]),
            ...draft.options
              .filter((k) => ['water', 'guard', 'parking', 'roof'].includes(k))
              .map((k) => t.list.place[k]),
          ].join(', ') || t.unknown,
        ],
        [
          t.list.place.residents,
          draft.options
            .filter((k) => ['student', 'worker', 'family'].includes(k))
            .map((k) => t.list.place[k])
            .join(', ') || t.unknown,
        ],
        [
          t.list.place.rules,
          draft.options
            .filter((k) => ['smoke', 'guests'].includes(k))
            .map((k) => t.list.place[k])
            .join(', ') || t.unknown,
        ],
        [t.list.place.gate, draft.gate || t.unknown],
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
        if (!ready) {
          setAttempt((n) => n + 1);
          return;
        }
        router.push(`/${locale}/list/done`, { transitionTypes: ['nav-forward'] });
      }}
    >
      <Progress step="review" t={t} locale={locale} />
      {attempt > 0 && !ready && (
        <div ref={alert} tabIndex={-1} role="alert" className="mb-6 rounded-md bg-tint-warm p-5">
          <p>{r.incomplete}</p>
          {sections.map(
            (section, i) =>
              (i === 0 ? !validPlace : !validCost) && (
                <Link
                  key={section.href}
                  href={section.href}
                  className="mr-5 inline-flex min-h-11 items-center underline"
                >
                  {section.title}
                </Link>
              ),
          )}
        </div>
      )}
      <p className="text-lg text-muted">{r.title}</p>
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
      <Suspense fallback={<div className="mt-8 h-60 animate-pulse rounded-md bg-subtle" />}>
        <ReviewDetails t={t} locale={locale} />
      </Suspense>
      <p className="mt-10 text-sm text-muted">{r.notLive}</p>
      <div className="mt-4 flex items-center justify-between gap-4 border-t border-line pt-6">
        <Link
          href={`/${locale}/list/cost`}
          transitionTypes={['nav-back']}
          className={secondaryButton}
        >
          {t.list.back}
        </Link>
        <button type="submit" className={primaryButton}>
          {r.submit}
        </button>
      </div>
    </form>
  );
}
