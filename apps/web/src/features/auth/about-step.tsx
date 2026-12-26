'use client';

import { useState, type FormEvent } from 'react';
import type { SessionUser } from '@findspace/contracts';
import { fill, formatNumber } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { Button } from '@findspace/ui/button';
import { CheckRow } from '@findspace/ui/choice';
import { ErrorSummary, type SummaryItem } from '@findspace/ui/error-summary';
import { FieldMessage } from '@findspace/ui/field';
import { useIdempotencyKey } from '@/lib/use-idempotency-key';
import { AboutFields, aboutErrors, aboutProfile, type AboutAnswers } from './about-fields';
import { saveProfile } from './auth-api';
import { AuthError, type ShownError } from './auth-error';
import type { AuthText } from './auth-text';
import { TermsLine } from './terms-line';

interface AboutStepProps {
  t: AuthText;
  locale: Locale;
  /** What Google calls them, when they came that way; empty otherwise. */
  name: string;
  onSaved: (user: SessionUser) => void;
}

/** Sign-up, part 1: the few answers that decide what we show. Everything else is asked when needed. */
export function AboutStep({ t, locale, name, onSaved }: AboutStepProps) {
  const a = t.about;
  const [answers, setAnswers] = useState<AboutAnswers>({
    firstName: name,
    lastName: '',
    intent: null,
    gender: null,
    occupation: null,
    institution: '',
  });
  const [adult, setAdult] = useState(false);
  const [terms, setTerms] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState<ShownError | null>(null);
  // One key for this form, so a retry after a network error saves once.
  const key = useIdempotencyKey();

  const errors =
    attempt > 0
      ? {
          ...aboutErrors(answers, a),
          adult: adult ? null : a.adultEmpty,
          terms: terms ? null : a.termsEmpty,
        }
      : null;
  const items: SummaryItem[] = Object.entries(errors ?? {}).flatMap(([field, message]) =>
    message ? [{ target: `about-${field}`, message }] : [],
  );

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setAttempt((n) => n + 1);
    const profile = aboutProfile(answers);
    if (!profile || !adult || !terms) return;
    setBusy(true);
    setShown(null);
    try {
      const { user } = await saveProfile({ ...profile, adult: true, terms: true }, key.get());
      onSaved(user);
    } catch (error) {
      setShown({ error, at: Date.now() });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form noValidate onSubmit={submit} className="mt-8 flex flex-col gap-7">
      {items.length > 1 && (
        <ErrorSummary
          attempt={attempt}
          title={fill(a.summaryMany, { n: formatNumber(items.length, locale) })}
          items={items}
        />
      )}

      <AboutFields
        answers={answers}
        onChange={setAnswers}
        errors={errors}
        after="#about-adult input"
        a={a}
        errorPrefix={t.common.errorPrefix}
        optional={t.common.optional}
      />

      <div className="flex flex-col gap-1 border-t border-line pt-5">
        <div id="about-adult">
          <CheckRow
            checked={adult}
            onChange={setAdult}
            invalid={!!errors?.adult}
            describedBy="about-adult-msg"
          >
            {a.adult}
          </CheckRow>
          <FieldMessage id="about-adult" error={errors?.adult} errorPrefix={t.common.errorPrefix} />
        </div>
        <TermsLine t={t} locale={locale} />
        <div id="about-terms">
          <CheckRow
            checked={terms}
            onChange={setTerms}
            invalid={!!errors?.terms}
            describedBy="about-terms-msg"
          >
            {a.terms}
          </CheckRow>
          <FieldMessage id="about-terms" error={errors?.terms} errorPrefix={t.common.errorPrefix} />
        </div>
      </div>

      <AuthError shown={shown} t={t} locale={locale} onExpire={() => setShown(null)} />

      <Button type="submit" block loading={busy} loadingText={a.saving}>
        {a.save}
      </Button>
    </form>
  );
}
