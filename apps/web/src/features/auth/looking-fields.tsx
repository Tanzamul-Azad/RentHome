import { useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import {
  areaIds,
  areas,
  budgetSteps,
  categories,
  moveIns,
  type PreferencesInput,
} from '@findspace/contracts';
import { fill, formatNumber, formatTaka } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { ChoiceChips } from '@findspace/ui/choice';
import { cn } from '@findspace/ui/cn';
import { FieldSet } from '@findspace/ui/field';
import type { Dictionary } from '@/i18n/dictionary';
import type { AuthText } from './auth-text';

interface LookingFieldsProps {
  value: PreferencesInput;
  onChange: (value: PreferencesInput) => void;
  l: AuthText['looking'];
  /** Place-type names, shared with search ("Seat", "Room" …). */
  types: Dictionary['search']['type'];
  locale: Locale;
  errorPrefix: string;
  optional: string;
}

/** Shown before the full list is opened; the pilot areas come first in the contract. */
const FIRST_AREAS = 6;

/** What someone is looking for: asked at sign-up, changed on their account page. All optional. */
export function LookingFields({
  value,
  onChange,
  l,
  types,
  locale,
  errorPrefix,
  optional,
}: LookingFieldsProps) {
  const set = (change: Partial<PreferencesInput>) => onChange({ ...value, ...change });
  const [allAreas, setAllAreas] = useState(false);
  const sortedAreas = useMemo(
    () =>
      areaIds
        .map((area) => ({ value: area, label: areas[area][locale] }))
        .sort((a, b) => a.label.localeCompare(b.label, locale)),
    [locale],
  );
  const first = areaIds.slice(0, FIRST_AREAS);
  const shownAreas = allAreas
    ? sortedAreas
    : sortedAreas.filter((area) => first.includes(area.value) || value.areas.includes(area.value));
  const budgetOptions = [
    { value: 'any', label: l.budgetAny },
    ...budgetSteps.map((step) => ({
      value: String(step),
      label: fill(l.budgetUpTo, { amount: formatTaka(step, locale) }),
    })),
  ];

  return (
    <>
      <FieldSet legend={l.types} optional={optional} errorPrefix={errorPrefix}>
        <ChoiceChips
          name="categories"
          multiple
          value={value.categories}
          onChange={(categories) => set({ categories })}
          options={categories.map((kind) => ({ value: kind, label: types[kind] }))}
        />
      </FieldSet>

      <FieldSet legend={l.areas} hint={l.areasHint} optional={optional} errorPrefix={errorPrefix}>
        <ChoiceChips
          name="areas"
          multiple
          value={value.areas}
          onChange={(areas) => set({ areas })}
          options={shownAreas}
        />
        <button
          type="button"
          aria-expanded={allAreas}
          onClick={() => setAllAreas((open) => !open)}
          className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-[15px] font-medium text-navy underline underline-offset-4"
        >
          {allAreas ? l.fewerAreas : fill(l.allAreas, { n: formatNumber(areaIds.length, locale) })}
          <ChevronDown
            aria-hidden="true"
            className={cn('size-4', allAreas && 'rotate-180')}
            strokeWidth={1.75}
          />
        </button>
      </FieldSet>

      <FieldSet legend={l.budget} hint={l.budgetHint} errorPrefix={errorPrefix}>
        <ChoiceChips
          name="budget"
          value={[value.maxBudget ? String(value.maxBudget) : 'any']}
          onChange={([step]) => set({ maxBudget: Number(step) || null })}
          options={budgetOptions}
        />
      </FieldSet>

      <FieldSet legend={l.moveIn} optional={optional} errorPrefix={errorPrefix}>
        <ChoiceChips
          name="moveIn"
          value={value.moveIn ? [value.moveIn] : []}
          onChange={([moveIn = null]) => set({ moveIn })}
          options={moveIns.map((when) => ({ value: when, label: l.moveIns[when] }))}
        />
      </FieldSet>
    </>
  );
}
