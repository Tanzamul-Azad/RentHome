'use client';

import { useState } from 'react';
import type { AccountDetails } from '@findspace/contracts';
import { toast } from '@findspace/ui/toast';
import type { Dictionary } from '@/i18n/dictionary';
import { ApiError } from '@/lib/api';
import { useIdempotencyKey } from '@/lib/use-idempotency-key';
import { fetchAccount } from './account-api';

/** Saves one section of the account page and says how it went. */
export function useSave(t: Dictionary['account'], onSaved: (details: AccountDetails) => void) {
  const key = useIdempotencyKey();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  /** True when saved. After a change made somewhere else, the newest answers are shown first. */
  async function save(send: (key: string) => Promise<AccountDetails>): Promise<boolean> {
    setBusy(true);
    setProblem(null);
    try {
      onSaved(await send(key.get()));
      key.reset();
      toast.success(t.saved);
      return true;
    } catch (error) {
      if (error instanceof ApiError && error.code === 'VERSION_CONFLICT') {
        key.reset();
        await fetchAccount().then(onSaved, () => undefined);
        setProblem(t.conflict);
      } else setProblem(t.notSaved);
      return false;
    } finally {
      setBusy(false);
    }
  }
  /** A changed answer is a new save, not a retry of the last one. */
  const changed = () => {
    key.reset();
    setProblem(null);
  };
  return { busy, problem, save, changed };
}
