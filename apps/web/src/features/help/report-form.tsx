'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { fill } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { Button } from '@findspace/ui/button';
import { ChoiceChips } from '@findspace/ui/choice';
import { Field, FieldSet, TextInput } from '@findspace/ui/field';
import type { Dictionary } from '@/i18n/dictionary';
import { api, ApiError } from '@/lib/api';
import { useIdempotencyKey } from '@/lib/use-idempotency-key';
import { receipt } from './receipt';
import { Sent } from './sent';

interface ReportProps {
  locale: Locale;
  text: Dictionary['help']['reportForm'];
  submitLabel: string;
}

/** The place's code, from its link or typed as it is; null when neither. */
export function placeCode(typed: string): string | null {
  const code = /(?:^|\/listing\/)([a-z]-[a-z0-9]{1,22})(?:[/?#]|$)/i.exec(typed.trim())?.[1];
  return code?.toLowerCase() ?? null;
}

/** Opened from a place's page, the form already names it. */
export function ReportForm(props: ReportProps) {
  const from = useSearchParams().get('listing') ?? '';
  return <ReportFields {...props} key={from} initial={placeCode(from) ?? ''} />;
}

function ReportFields({
  locale,
  text: t,
  submitLabel,
  initial,
}: ReportProps & { initial: string }) {
  const [place, setPlace] = useState(initial);
  const [reason, setReason] = useState<keyof typeof t.reasons>();
  const [details, setDetails] = useState('');
  const [tried, setTried] = useState(false);
  // The code the server does not know, so the message goes once it is changed.
  const [unknown, setUnknown] = useState<string>();
  const [failed, setFailed] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [reference, setReference] = useState<string>();
  const key = useIdempotencyKey();
  const code = placeCode(place);
  const errors = {
    listing: !code ? t.placeEmpty : code === unknown ? t.placeUnknown : null,
    reason: reason ? null : t.reasonEmpty,
  };

  const change = (apply: () => void) => {
    key.reset();
    setFailed(null);
    apply();
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const focus = (name: string) => form.querySelector<HTMLElement>(`[name=${name}]`)?.focus();
    setTried(true);
    if (errors.listing || errors.reason) return focus(errors.listing ? 'listing' : 'reason');
    setBusy(true);
    setFailed(null);
    try {
      const sent = await api('/v1/reports', {
        method: 'POST',
        body: { listing: code, reason, details: details.trim() },
        schema: receipt,
        idempotencyKey: key.get(),
      });
      setReference(sent.reference);
    } catch (error) {
      const why = error instanceof ApiError ? error.code : null;
      if (why === 'VALIDATION' && code) {
        setUnknown(code);
        focus('listing');
      } else setFailed(why === 'OFFLINE' ? t.offline : t.failed);
    } finally {
      setBusy(false);
    }
  };

  const back = code && code !== unknown && (
    <Link
      href={`/${locale}/listing/${code}`}
      className="inline-flex min-h-11 items-center text-navy underline underline-offset-4"
    >
      {t.back}
    </Link>
  );

  if (reference)
    return (
      <Sent
        title={fill(t.done, { id: reference })}
        again={t.again}
        onAgain={() => {
          key.reset();
          setReference(undefined);
          setReason(undefined);
          setDetails('');
          setTried(false);
        }}
      >
        {back}
      </Sent>
    );
  return (
    <form
      noValidate
      onSubmit={submit}
      className="flex flex-col gap-6 rounded-lg bg-surface p-5 md:p-8"
    >
      <div>
        <Field
          label={t.listing}
          hint={t.placeHint}
          error={tried ? errors.listing : null}
          errorPrefix={t.errorPrefix}
        >
          {(ids) => (
            <TextInput
              {...ids}
              name="listing"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              maxLength={300}
              value={place}
              onChange={(event) => change(() => setPlace(event.target.value))}
            />
          )}
        </Field>
        {initial && back}
      </div>
      <FieldSet legend={t.reason} error={tried ? errors.reason : null} errorPrefix={t.errorPrefix}>
        <ChoiceChips
          name="reason"
          value={reason ? [reason] : []}
          onChange={([value]) => change(() => setReason(value))}
          options={(Object.keys(t.reasons) as (keyof typeof t.reasons)[]).map((value) => ({
            value,
            label: t.reasons[value],
          }))}
        />
      </FieldSet>
      <Field label={t.note} hint={t.hint} optional={t.optional} errorPrefix={t.errorPrefix}>
        {(ids) => (
          <textarea
            {...ids}
            name="details"
            rows={3}
            maxLength={500}
            value={details}
            onChange={(event) => change(() => setDetails(event.target.value))}
            className="ui-input h-auto py-3"
          />
        )}
      </Field>
      {failed && (
        <p role="alert" className="text-accent">
          {failed}
        </p>
      )}
      <Button type="submit" className="sm:self-start" loading={busy} loadingText={t.sending}>
        {submitLabel}
      </Button>
    </form>
  );
}
