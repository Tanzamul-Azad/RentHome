'use client';

import { useRef, useState, type FormEvent } from 'react';
import type { SignedIn } from '@findspace/contracts';
import type { Locale } from '@findspace/i18n/locales';
import { Button } from '@findspace/ui/button';
import { Field, PasswordInput, TextInput } from '@findspace/ui/field';
import { Notice } from '@findspace/ui/notice';
import { toast } from '@findspace/ui/toast';
import { newIdempotencyKey } from '@/lib/api';
import { requestCode, signInWithPassword } from './auth-api';
import { AuthError, lockedUntil, type ShownError } from './auth-error';
import type { AuthText } from './auth-text';
import type { Pending } from './pending';

interface EmailStepProps {
  t: AuthText;
  locale: Locale;
  initialEmail: string;
  onCodeSent: (pending: Pending) => void;
  onOtherWays: () => void;
  onSignedIn: (result: SignedIn) => void;
}

const looksLikeEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);

/** Email: a code by default (new and returning people), or a password for accounts that set one. */
export function EmailStep({
  t,
  locale,
  initialEmail,
  onCodeSent,
  onOtherWays,
  onSignedIn,
}: EmailStepProps) {
  const e = t.email;
  const [mode, setMode] = useState<'code' | 'password'>('code');
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState<ShownError | null>(null);
  const emailInput = useRef<HTMLInputElement>(null);
  const passwordInput = useRef<HTMLInputElement>(null);

  const trimmed = email.trim();
  const emailError = !submitted
    ? null
    : trimmed === ''
      ? e.empty
      : looksLikeEmail(trimmed)
        ? null
        : e.invalid;
  const passwordError =
    submitted && mode === 'password' && password === '' ? e.passwordEmpty : null;
  const locked = lockedUntil(shown) !== null;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (trimmed === '' || !looksLikeEmail(trimmed)) {
      emailInput.current?.focus();
      return;
    }
    if (mode === 'password' && password === '') {
      passwordInput.current?.focus();
      return;
    }
    setBusy(true);
    setShown(null);
    try {
      if (mode === 'code') {
        const sent = await requestCode('email', trimmed.toLowerCase(), newIdempotencyKey());
        toast.success(t.code.sent);
        onCodeSent({
          channel: 'email',
          to: trimmed.toLowerCase(),
          resendAt: Date.now() + sent.resendIn * 1000,
        });
      } else {
        onSignedIn(await signInWithPassword(trimmed, password, newIdempotencyKey()));
      }
    } catch (error) {
      setShown({ error, at: Date.now() });
    } finally {
      setBusy(false);
    }
  };

  const switchMode = (next: 'code' | 'password', fromForgot = false) => {
    setMode(next);
    setForgot(fromForgot);
    setShown(null);
    setPassword('');
  };

  return (
    <form noValidate onSubmit={submit} className="mt-8 flex flex-col gap-5">
      <Field
        label={e.label}
        hint={mode === 'code' ? e.hint : undefined}
        error={emailError}
        errorPrefix={t.common.errorPrefix}
      >
        {(ids) => (
          <TextInput
            {...ids}
            ref={emailInput}
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint={mode === 'code' ? 'send' : 'next'}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            onKeyDown={(event) => {
              // The keyboard's "Next" goes on to the empty password box instead of failing the form.
              if (event.key === 'Enter' && mode === 'password' && password === '') {
                event.preventDefault();
                passwordInput.current?.focus();
              }
            }}
            placeholder="name@example.com"
          />
        )}
      </Field>

      {mode === 'password' && (
        <Field
          label={e.password}
          hint={e.passwordNote}
          error={passwordError}
          errorPrefix={t.common.errorPrefix}
        >
          {(ids) => (
            <PasswordInput
              {...ids}
              ref={passwordInput}
              autoComplete="current-password"
              enterKeyHint="go"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              showLabel={e.show}
              hideLabel={e.hide}
            />
          )}
        </Field>
      )}

      {forgot && <Notice tone="info">{e.forgotNote}</Notice>}

      <AuthError shown={shown} t={t} locale={locale} onExpire={() => setShown(null)} />

      <Button
        type="submit"
        block
        loading={busy}
        loadingText={mode === 'code' ? t.start.sending : e.signingIn}
        disabled={locked}
      >
        {mode === 'code' ? e.sendCode : e.signIn}
      </Button>

      {/* Phones: one link per row, both on the text edge. Wider: the pair splits left and right. */}
      <div className="-mt-2 flex flex-col items-start sm:flex-row sm:flex-wrap sm:justify-between sm:gap-x-4">
        {mode === 'code' ? (
          <Button
            variant="quiet"
            size="md"
            className="-ml-4"
            onClick={() => switchMode('password')}
          >
            {e.usePassword}
          </Button>
        ) : (
          <>
            <Button
              variant="quiet"
              size="md"
              className="-ml-4"
              onClick={() => switchMode('code', true)}
            >
              {e.forgot}
            </Button>
            <Button
              variant="quiet"
              size="md"
              className="-ml-4 sm:-mr-4 sm:ml-0"
              onClick={() => switchMode('code')}
            >
              {e.useCode}
            </Button>
          </>
        )}
      </div>

      <div className="border-t border-line pt-4">
        <Button variant="quiet" size="md" className="-ml-4" onClick={onOtherWays}>
          {e.otherWays}
        </Button>
      </div>
    </form>
  );
}
