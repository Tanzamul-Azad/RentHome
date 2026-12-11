'use client';

import { useRef } from 'react';
import { newIdempotencyKey } from './api';

/**
 * One key per attempt at an action: made on first use (never during prerender) and kept for
 * retries, so a resend after a network error is not done twice. `reset` starts a new attempt.
 */
export function useIdempotencyKey() {
  const key = useRef<string | null>(null);
  return {
    get: () => (key.current ??= newIdempotencyKey()),
    reset: () => {
      key.current = null;
    },
  };
}
