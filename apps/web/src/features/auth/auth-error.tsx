'use client';

import { useEffect } from 'react';
import { fill, formatDuration, formatNumber } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import { Notice } from '@renthome/ui/notice';
import { ApiError } from '@/lib/api';
import { useCountdown } from '@/lib/use-countdown';
import type { AuthText } from './auth-text';

export interface ShownError {
  error: unknown;
  /** When the error arrived, so waits count down from there. */
  at: number;
}

/** Wait time in epoch ms for a lock or rate limit, or null. */
export function lockedUntil(shown: ShownError | null): number | null {
  if (!shown || !(shown.error instanceof ApiError) || !shown.error.retryAfter) return null;
  return shown.at + shown.error.retryAfter * 1000;
}

function message(
  error: unknown,
  t: AuthText,
  locale: Locale,
  wait: number,
  provider: string,
): string {
  const e = t.errors;
  if (!(error instanceof ApiError)) return e.generic;
  const time = formatDuration(wait, locale);
  switch (error.code) {
    case 'WRONG_CODE':
      return error.attemptsLeft === 1
        ? e.WRONG_CODE_ONE
        : fill(e.WRONG_CODE, { n: formatNumber(error.attemptsLeft ?? 0, locale) });
    case 'TOO_MANY_ATTEMPTS':
      return fill(e.TOO_MANY_ATTEMPTS, { time });
    case 'RATE_LIMITED':
      return fill(e.RATE_LIMITED, { time });
    case 'CODE_EXPIRED':
    case 'INVALID_CREDENTIALS':
    case 'ACCOUNT_SUSPENDED':
    case 'OFFLINE':
    case 'NETWORK':
    case 'UNAVAILABLE':
      return e[error.code];
    case 'PROVIDER_CANCELLED':
    case 'PROVIDER_FAILED':
      return fill(e[error.code], { provider });
    default:
      return e.generic;
  }
}

interface AuthErrorProps {
  shown: ShownError | null;
  t: AuthText;
  locale: Locale;
  provider?: string;
  /** Called when a lock or rate limit runs out, so the screen can clear the message. */
  onExpire?: () => void;
}

/** The step's error, read out once; locks and rate limits count down live and clear themselves. */
export function AuthError({ shown, t, locale, provider = '', onExpire }: AuthErrorProps) {
  const until = lockedUntil(shown);
  const wait = useCountdown(until);
  const expired = until !== null && wait === 0;
  useEffect(() => {
    if (expired) onExpire?.();
  }, [expired, onExpire]);
  if (!shown || expired) return null;
  const ref = shown.error instanceof ApiError ? shown.error.ref : undefined;
  return (
    <Notice tone="danger" live className="mt-5">
      {until === null ? (
        message(shown.error, t, locale, 0, provider)
      ) : (
        <>
          {/* Read out once with the starting wait; the ticking copy is for eyes only. */}
          <span className="sr-only">
            {message(shown.error, t, locale, Math.ceil((until - shown.at) / 1000), provider)}
          </span>
          <span aria-hidden="true">{message(shown.error, t, locale, wait ?? 0, provider)}</span>
        </>
      )}
      {ref && (
        <span className="mt-1 block text-[13px] text-muted">{fill(t.errors.ref, { ref })}</span>
      )}
    </Notice>
  );
}
