'use client';

import { use, useState, type FormEvent } from 'react';
import type { AccountDetails, PreferencesInput, SignInMethod } from '@renthome/contracts';
import type { Locale } from '@renthome/i18n/locales';
import { Button } from '@renthome/ui/button';
import { CheckRow } from '@renthome/ui/choice';
import { FieldSet } from '@renthome/ui/field';
import { fetchAccount } from '@/features/account/account-api';
import { mySearch } from '@/features/account/my-search';
import { keepAlert } from '@/features/saved/alerts-store';
import { createAlert } from '@/features/saved/me-api';
import { alertQuery } from '@/features/search/search-sentence';
import type { Dictionary } from '@/i18n/dictionary';
import { useIdempotencyKey } from '@/lib/use-idempotency-key';
import { savePreferences } from './auth-api';
import { AuthError, type ShownError } from './auth-error';
import type { AuthText } from './auth-text';
import { LookingFields } from './looking-fields';

interface LookingStepProps {
  t: AuthText;
  types: Dictionary['search']['type'];
  locale: Locale;
  methods: Promise<SignInMethod[]>;
  /** How this account can be reached. A channel the server cannot send on is not offered. */
  channels: { sms: boolean; email: boolean };
  /** What we now know about them, or null when it could not be read. */
  onDone: (details: AccountDetails | null) => void;
}

const nothing: PreferencesInput = { categories: [], areas: [], maxBudget: null, moveIn: null };

/** Sign-up, part 2 (only for people looking): enough to open a useful first search. All optional. */
export function LookingStep({ t, types, locale, methods, channels, onDone }: LookingStepProps) {
  const l = t.looking;
  const ways = use(methods);
  const bySms = channels.sms && ways.includes('sms');
  const byEmail = channels.email && ways.includes('email');
  const [preferences, setPreferences] = useState(nothing);
  const [sms, setSms] = useState(false);
  const [email, setEmail] = useState(false);
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState<ShownError | null>(null);
  const key = useIdempotencyKey();
  const alertKey = useIdempotencyKey();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setShown(null);
    try {
      const details = await savePreferences(preferences, key.get());
      if (sms || email) {
        const query = alertQuery(mySearch(details));
        keepAlert(
          await createAlert(
            { query, channels: { sms, email }, frequency: 'daily' },
            alertKey.get(),
          ),
        );
      }
      onDone(details);
    } catch (error) {
      setShown({ error, at: Date.now() });
      setBusy(false);
    }
  };

  // The first search still leaves out places this person cannot take.
  const skip = async () => {
    setBusy(true);
    onDone(await fetchAccount().catch(() => null));
  };

  return (
    <form noValidate onSubmit={submit} className="mt-8 flex flex-col gap-7">
      <LookingFields
        value={preferences}
        onChange={setPreferences}
        l={l}
        types={types}
        locale={locale}
        errorPrefix={t.common.errorPrefix}
        optional={t.common.optional}
      />

      {(bySms || byEmail) && (
        // The rule sits on a wrapper: on a fieldset, the legend would cut through it.
        <div className="border-t border-line pt-5">
          <FieldSet legend={l.alerts} hint={l.alertsHint} errorPrefix={t.common.errorPrefix}>
            {bySms && (
              <CheckRow checked={sms} onChange={setSms}>
                {l.smsAlerts}
              </CheckRow>
            )}
            {byEmail && (
              <CheckRow checked={email} onChange={setEmail}>
                {l.emailAlerts}
              </CheckRow>
            )}
          </FieldSet>
        </div>
      )}

      <AuthError shown={shown} t={t} locale={locale} onExpire={() => setShown(null)} />

      <div className="flex flex-col gap-2.5 sm:flex-row-reverse">
        <Button type="submit" block className="sm:flex-1" loading={busy} loadingText={l.finishing}>
          {l.finish}
        </Button>
        <Button
          variant="secondary"
          className="sm:w-auto"
          block
          onClick={() => void skip()}
          disabled={busy}
        >
          {l.skip}
        </Button>
      </div>
    </form>
  );
}
