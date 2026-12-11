'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useId, useState } from 'react';
import { toLatinDigits } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import type { Dictionary } from '@/i18n/dictionary';

interface SignInFormProps {
  locale: Locale;
  t: Dictionary['signin'];
}

/** Only same-site pages in this language, so a crafted link cannot send people elsewhere. */
function safeNext(value: string | null, locale: Locale): string {
  return value && value.startsWith(`/${locale}/`) && !value.startsWith('//')
    ? value
    : `/${locale}/search`;
}

/** Bangladesh mobile numbers: 11 digits, 013 to 019. Bangla digits and +88 are accepted. */
function normalisePhone(text: string): string | null {
  const local = toLatinDigits(text)
    .replace(/[\s-]/g, '')
    .replace(/^\+?88/, '');
  return /^01[3-9]\d{8}$/.test(local) ? local : null;
}

export function SignInForm(props: SignInFormProps) {
  return <SignInFormView {...props} next={safeNext(useSearchParams().get('next'), props.locale)} />;
}

/** Sign-in opens at launch: the form validates the number, then says plainly that nothing was sent. */
export function SignInFormView({ t, next }: { t: SignInFormProps['t']; next: string }) {
  const id = useId();
  const [value, setValue] = useState('');
  const [state, setState] = useState<'idle' | 'invalid' | 'done'>('idle');

  if (state === 'done') {
    return (
      <div role="status" className="mt-8">
        <p className="text-[15px]">{t.notLiveDone}</p>
        <Link
          href={next}
          className="mt-6 inline-flex h-12 items-center rounded-sm bg-navy px-6 text-[15px] font-medium text-canvas hover:bg-ink"
        >
          {t.continue}
        </Link>
      </div>
    );
  }

  return (
    <form
      noValidate
      className="mt-8"
      onSubmit={(event) => {
        event.preventDefault();
        setState(normalisePhone(value) ? 'done' : 'invalid');
      }}
    >
      <label htmlFor={id} className="text-[15px]">
        {t.phone}
      </label>
      <input
        id={id}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          if (state === 'invalid') setState('idle');
        }}
        aria-invalid={state === 'invalid' ? true : undefined}
        aria-describedby={`${id}-hint`}
        placeholder="01XXXXXXXXX"
        className="mt-2 h-12 w-full rounded-xs border border-line-strong bg-surface px-3 text-[17px] tracking-wide tabular-nums focus:border-navy focus:outline-none aria-invalid:border-accent"
      />
      <p
        id={`${id}-hint`}
        className={state === 'invalid' ? 'mt-2 text-sm text-accent' : 'mt-2 text-[13px] text-muted'}
      >
        {state === 'invalid' ? t.invalid : t.hint}
      </p>
      <button
        type="submit"
        className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-sm bg-navy text-[15px] font-medium text-canvas hover:bg-ink"
      >
        {t.submit}
      </button>
      <p className="mt-4 text-[13px] text-muted">{t.notLive}</p>
    </form>
  );
}
