'use client';

import { useState, type FormEvent, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { Building2, KeyRound, Search } from 'lucide-react';
import {
  genders,
  institutionMax,
  intents,
  nameMax,
  occupations,
  type Gender,
  type Intent,
  type Occupation,
  type SessionUser,
} from '@renthome/contracts';
import { fill, formatNumber } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import { Button } from '@renthome/ui/button';
import { CheckRow, ChoiceCards, ChoiceChips } from '@renthome/ui/choice';
import { ErrorSummary, type SummaryItem } from '@renthome/ui/error-summary';
import { Field, FieldMessage, FieldSet, TextInput } from '@renthome/ui/field';
import { FillNodes } from '@/components/fill-nodes';
import { useIdempotencyKey } from '@/lib/use-idempotency-key';
import { saveProfile } from './auth-api';
import { AuthError, type ShownError } from './auth-error';
import type { AuthText } from './auth-text';

interface AboutStepProps {
  t: AuthText;
  locale: Locale;
  onSaved: (user: SessionUser) => void;
}

const intentIcons = { find: <Search />, list: <KeyRound />, both: <Building2 /> } as const;

/**
 * Phone keyboards label Enter "Next" here, so it moves on to the next question rather than
 * submitting a form whose choices below are still empty.
 */
const nextOnEnter = (selector: string) => (event: KeyboardEvent<HTMLInputElement>) => {
  if (event.key !== 'Enter') return;
  event.preventDefault();
  event.currentTarget.form?.querySelector<HTMLElement>(selector)?.focus();
};

/** Sign-up, part 1: the few answers that decide what we show. Everything else is asked when needed. */
export function AboutStep({ t, locale, onSaved }: AboutStepProps) {
  const a = t.about;
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [intent, setIntent] = useState<Intent | null>(null);
  const [gender, setGender] = useState<Gender | null>(null);
  const [occupation, setOccupation] = useState<Occupation | null>(null);
  const [institution, setInstitution] = useState('');
  const [adult, setAdult] = useState(false);
  const [terms, setTerms] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState<ShownError | null>(null);
  // One key for this form, so a retry after a network error saves once.
  const key = useIdempotencyKey();

  const checked = attempt > 0;
  const errors = {
    firstName: !checked ? null : firstName.trim() === '' ? a.firstNameEmpty : firstName.length > nameMax ? a.nameTooLong : null,
    lastName: checked && lastName.length > nameMax ? a.nameTooLong : null,
    intent: checked && !intent ? a.intentEmpty : null,
    gender: checked && !gender ? a.genderEmpty : null,
    institution: checked && institution.length > institutionMax ? a.institutionTooLong : null,
    adult: checked && !adult ? a.adultEmpty : null,
    terms: checked && !terms ? a.termsEmpty : null,
  };
  const items: SummaryItem[] = Object.entries(errors).flatMap(([field, message]) =>
    message ? [{ target: `about-${field}`, message }] : [],
  );

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setAttempt((n) => n + 1);
    const valid =
      firstName.trim() !== '' &&
      firstName.length <= nameMax &&
      lastName.length <= nameMax &&
      institution.length <= institutionMax &&
      intent &&
      gender &&
      adult &&
      terms;
    if (!valid) return;
    setBusy(true);
    setShown(null);
    try {
      const { user } = await saveProfile(
        {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          intent,
          gender,
          occupation,
          institution: occupation && institution.trim() ? institution.trim() : null,
          adult: true,
          terms: true,
        },
        key.get(),
      );
      onSaved(user);
    } catch (error) {
      setShown({ error, at: Date.now() });
    } finally {
      setBusy(false);
    }
  };

  const link = (href: string, label: string) => (
    <Link href={`/${locale}/${href}`} target="_blank" className="text-navy underline underline-offset-2">
      {label}
    </Link>
  );

  return (
    <form noValidate onSubmit={submit} className="mt-8 flex flex-col gap-7">
      {items.length > 1 && (
        <ErrorSummary
          attempt={attempt}
          title={fill(a.summaryMany, { n: formatNumber(items.length, locale) })}
          items={items}
        />
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="about-firstName" label={a.firstName} hint={a.nameHint} error={errors.firstName} errorPrefix={t.common.errorPrefix}>
          {(ids) => (
            <TextInput
              {...ids}
              autoComplete="given-name"
              autoCapitalize="words"
              enterKeyHint="next"
              onKeyDown={nextOnEnter('#about-lastName')}
              maxLength={nameMax + 10}
              value={firstName}
              onChange={(event) => setFirstName(event.target.value)}
            />
          )}
        </Field>
        <Field
          id="about-lastName"
          label={a.lastName}
          optional={t.common.optional}
          error={errors.lastName}
          errorPrefix={t.common.errorPrefix}
        >
          {(ids) => (
            <TextInput
              {...ids}
              autoComplete="family-name"
              autoCapitalize="words"
              enterKeyHint="next"
              onKeyDown={nextOnEnter('#about-intent input')}
              maxLength={nameMax + 10}
              value={lastName}
              onChange={(event) => setLastName(event.target.value)}
            />
          )}
        </Field>
      </div>

      <FieldSet id="about-intent" legend={a.intent} error={errors.intent} errorPrefix={t.common.errorPrefix}>
        <ChoiceCards
          name="intent"
          columns={1}
          value={intent}
          onChange={setIntent}
          invalid={!!errors.intent}
          options={intents.map((value) => ({
            value,
            label: a.intents[value].label,
            description: a.intents[value].description,
            icon: intentIcons[value],
          }))}
        />
      </FieldSet>

      <FieldSet id="about-gender" legend={a.gender} hint={a.genderHint} error={errors.gender} errorPrefix={t.common.errorPrefix}>
        <ChoiceChips
          name="gender"
          value={gender ? [gender] : []}
          onChange={([value]) => setGender(value ?? null)}
          options={genders.map((value) => ({ value, label: a.genders[value] }))}
        />
      </FieldSet>

      <FieldSet legend={a.occupation} optional={t.common.optional} errorPrefix={t.common.errorPrefix}>
        <ChoiceChips
          name="occupation"
          value={occupation ? [occupation] : []}
          onChange={([value]) => setOccupation(value ?? null)}
          options={occupations.map((value) => ({ value, label: a.occupations[value] }))}
        />
        {occupation && (
          <Field
            id="about-institution"
            className="mt-4"
            label={a.institution[occupation]}
            optional={t.common.optional}
            hint={a.institutionHint}
            error={errors.institution}
            errorPrefix={t.common.errorPrefix}
          >
            {(ids) => (
              <TextInput
                {...ids}
                autoComplete={occupation === 'job' ? 'organization' : 'off'}
                autoCapitalize="words"
                enterKeyHint="next"
                onKeyDown={nextOnEnter('#about-adult input')}
                value={institution}
                onChange={(event) => setInstitution(event.target.value)}
              />
            )}
          </Field>
        )}
      </FieldSet>

      <div className="flex flex-col gap-1 border-t border-line pt-5">
        <div id="about-adult">
          <CheckRow checked={adult} onChange={setAdult} invalid={!!errors.adult} describedBy="about-adult-msg">
            {a.adult}
          </CheckRow>
          <FieldMessage id="about-adult" error={errors.adult} errorPrefix={t.common.errorPrefix} />
        </div>
        <div id="about-terms">
          <CheckRow checked={terms} onChange={setTerms} invalid={!!errors.terms} describedBy="about-terms-msg">
            <FillNodes
              text={a.terms}
              values={{ terms: link('terms', t.start.termsLink), privacy: link('privacy', t.start.privacyLink) }}
            />
          </CheckRow>
          <FieldMessage id="about-terms" error={errors.terms} errorPrefix={t.common.errorPrefix} />
        </div>
      </div>

      <AuthError shown={shown} t={t} locale={locale} onExpire={() => setShown(null)} />

      <Button type="submit" block loading={busy} loadingText={a.saving}>
        {a.save}
      </Button>
    </form>
  );
}
