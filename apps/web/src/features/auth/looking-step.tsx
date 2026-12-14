'use client';

import { useState, type FormEvent } from 'react';
import {
  areaIds,
  areas,
  budgetSteps,
  categories,
  moveIns,
  type AreaId,
  type Category,
  type MoveIn,
  type PreferencesInput,
} from '@renthome/contracts';
import { fill, formatTaka } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import { Button } from '@renthome/ui/button';
import { CheckRow, ChoiceChips } from '@renthome/ui/choice';
import { FieldSet } from '@renthome/ui/field';
import type { Dictionary } from '@/i18n/dictionary';
import { useIdempotencyKey } from '@/lib/use-idempotency-key';
import { savePreferences } from './auth-api';
import { AuthError, type ShownError } from './auth-error';
import type { AuthText } from './auth-text';

interface LookingStepProps {
  t: AuthText;
  /** Place-type names, shared with search ("Seat", "Room" …). */
  types: Dictionary['search']['type'];
  locale: Locale;
  /** Alert channels this account can receive (no SMS choice without a phone number). */
  channels: { sms: boolean; email: boolean };
  onDone: (preferences: PreferencesInput | null) => void;
}

/** Sign-up, part 2 (only for people looking): enough to open a useful first search. All optional. */
export function LookingStep({ t, types, locale, channels, onDone }: LookingStepProps) {
  const l = t.looking;
  const [kinds, setKinds] = useState<Category[]>([]);
  const [where, setWhere] = useState<AreaId[]>([]);
  const [budget, setBudget] = useState<string>('any');
  const [moveIn, setMoveIn] = useState<MoveIn | null>(null);
  const [smsAlerts, setSmsAlerts] = useState(false);
  const [emailAlerts, setEmailAlerts] = useState(false);
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState<ShownError | null>(null);
  const key = useIdempotencyKey();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const preferences: PreferencesInput = {
      categories: kinds,
      areas: where,
      maxBudget: budget === 'any' ? null : Number(budget),
      moveIn,
      smsAlerts,
      emailAlerts,
    };
    setBusy(true);
    setShown(null);
    try {
      await savePreferences(preferences, key.get());
      onDone(preferences);
    } catch (error) {
      setShown({ error, at: Date.now() });
      setBusy(false);
    }
  };

  const budgetOptions = [
    { value: 'any', label: l.budgetAny },
    ...budgetSteps.map((step) => ({
      value: String(step),
      label: fill(l.budgetUpTo, { amount: formatTaka(step, locale) }),
    })),
  ];

  return (
    <form noValidate onSubmit={submit} className="mt-8 flex flex-col gap-7">
      <FieldSet legend={l.types} optional={t.common.optional} errorPrefix={t.common.errorPrefix}>
        <ChoiceChips
          name="categories"
          multiple
          value={kinds}
          onChange={setKinds}
          options={categories.map((value) => ({ value, label: types[value] }))}
        />
      </FieldSet>

      <FieldSet
        legend={l.areas}
        hint={l.areasHint}
        optional={t.common.optional}
        errorPrefix={t.common.errorPrefix}
      >
        <ChoiceChips
          name="areas"
          multiple
          value={where}
          onChange={setWhere}
          options={areaIds.map((value) => ({ value, label: areas[value][locale] }))}
        />
      </FieldSet>

      <FieldSet legend={l.budget} hint={l.budgetHint} errorPrefix={t.common.errorPrefix}>
        <ChoiceChips
          name="budget"
          value={[budget]}
          onChange={([value]) => setBudget(value ?? 'any')}
          options={budgetOptions}
        />
      </FieldSet>

      <FieldSet legend={l.moveIn} optional={t.common.optional} errorPrefix={t.common.errorPrefix}>
        <ChoiceChips
          name="moveIn"
          value={moveIn ? [moveIn] : []}
          onChange={([value]) => setMoveIn(value ?? null)}
          options={moveIns.map((value) => ({ value, label: l.moveIns[value] }))}
        />
      </FieldSet>

      {/* The rule sits on a wrapper: on a fieldset, the legend would cut through it. */}
      <div className="border-t border-line pt-5">
        <FieldSet legend={l.alerts} hint={l.alertsHint} errorPrefix={t.common.errorPrefix}>
          {channels.sms && (
            <CheckRow checked={smsAlerts} onChange={setSmsAlerts}>
              {l.smsAlerts}
            </CheckRow>
          )}
          {channels.email && (
            <CheckRow checked={emailAlerts} onChange={setEmailAlerts}>
              {l.emailAlerts}
            </CheckRow>
          )}
        </FieldSet>
      </div>

      <AuthError shown={shown} t={t} locale={locale} onExpire={() => setShown(null)} />

      <div className="flex flex-col gap-2.5 sm:flex-row-reverse">
        <Button type="submit" block className="sm:flex-1" loading={busy} loadingText={l.finishing}>
          {l.finish}
        </Button>
        <Button
          variant="secondary"
          className="sm:w-auto"
          block
          onClick={() => onDone(null)}
          disabled={busy}
        >
          {l.skip}
        </Button>
      </div>
    </form>
  );
}
