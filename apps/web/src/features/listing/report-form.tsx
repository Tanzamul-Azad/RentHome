'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useRef, useState, type FormEvent } from 'react';
import { fill } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import { Button } from '@renthome/ui/button';
import type { Dictionary } from '@/i18n/dictionary';
import { api, usingMocks } from '@/lib/api';
import { useIdempotencyKey } from '@/lib/use-idempotency-key';

interface ReportProps {
  locale: Locale;
  options: { id: string; label: string }[];
  text: Dictionary['help']['reportForm'];
  submitLabel: string;
}
export function ReportForm(props: ReportProps) {
  const id = useSearchParams().get('listing') ?? '';
  return (
    <ReportFields {...props} key={id} initial={props.options.some((o) => o.id === id) ? id : ''} />
  );
}
function ReportFields({
  locale,
  options,
  text: t,
  submitLabel,
  initial,
}: ReportProps & { initial: string }) {
  const [listing, setListing] = useState(initial);
  const [receipt, setReceipt] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const result = useRef<HTMLParagraphElement>(null);
  const key = useIdempotencyKey();
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || !usingMocks) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    if (!listing || !data.get('reason')) {
      setError(t.required);
      form.querySelector<HTMLElement>(listing ? '[name=reason]' : 'select')?.focus();
      return;
    }
    if (!navigator.onLine) {
      setError(t.offline);
      return;
    }
    setBusy(true);
    setError('');
    try {
      const { ReportReceipt } = await import('@renthome/contracts');
      const response = await api('/v1/reports', {
        method: 'POST',
        body: Object.fromEntries(data),
        idempotencyKey: key.get(),
        schema: ReportReceipt,
      });
      setReceipt(response.reference);
      requestAnimationFrame(() => result.current?.focus());
    } catch {
      setError(navigator.onLine ? t.failed : t.offline);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="rounded-md bg-surface p-5 text-ink md:p-6">
      {receipt ? (
        <div>
          <p
            ref={result}
            tabIndex={-1}
            role="status"
            className="motion-feedback rounded-sm bg-tint-sky p-4"
          >
            {fill(t.done, { id: receipt })}
          </p>
          <Button
            className="mt-4"
            variant="secondary"
            onClick={() => {
              key.reset();
              setReceipt('');
            }}
          >
            {t.again}
          </Button>
        </div>
      ) : !usingMocks ? (
        <p>{t.unavailable}</p>
      ) : (
        <form
          onSubmit={submit}
          noValidate
          onChange={() => {
            key.reset();
            setError('');
          }}
        >
          <fieldset disabled={busy} className="min-w-0">
            <label className="block font-medium">
              {t.listing}
              <select
                name="listing"
                required
                value={listing}
                onChange={(e) => setListing(e.target.value)}
                className="mt-2 h-12 w-full min-w-0 rounded-sm border border-line-strong px-3 text-base font-normal"
              >
                <option value="">{t.choose}</option>
                {options.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label} · {o.id}
                  </option>
                ))}
              </select>
            </label>
            <fieldset className="mt-5">
              <legend className="font-medium">{t.reason}</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {Object.entries(t.reasons).map(([key, value]) => (
                  <label
                    key={key}
                    className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-subtle px-4 text-sm has-checked:bg-tint-sky"
                  >
                    <input
                      type="radio"
                      name="reason"
                      required
                      value={key}
                      className="size-4 accent-navy"
                    />
                    {value}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="mt-5 block">
              {t.note}
              <textarea
                aria-describedby="report-hint"
                name="details"
                rows={3}
                maxLength={500}
                className="mt-2 block w-full rounded-sm border border-line-strong p-3 text-base"
              />
            </label>
            <p id="report-hint" className="mt-1 text-sm text-muted">
              {t.hint}
            </p>
            {error && (
              <p role="alert" className="mt-3 text-accent">
                {error}
              </p>
            )}
            <Button type="submit" block loading={busy} loadingText={t.sending} className="mt-5">
              {submitLabel}
            </Button>
          </fieldset>
        </form>
      )}
      {listing && (
        <Link
          href={`/${locale}/listing/${listing}`}
          className="mt-2 inline-flex min-h-11 items-center text-sm text-navy underline underline-offset-4"
        >
          {t.back}
        </Link>
      )}
    </div>
  );
}
