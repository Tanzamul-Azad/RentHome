import { ApiError } from '@/lib/api';
import type { Problem, SectionProps } from './desk-props';

const kinds: Record<string, Problem> = {
  VERSION_CONFLICT: 'conflict',
  ALREADY_DECIDED: 'decided',
  NOT_FOUND: 'decided',
  OWN_LISTING: 'own',
};

/** Says why an action failed, and reads the list again when someone else got there first. */
export function onProblem({ say, data }: SectionProps, reload: () => void) {
  return (error: unknown): Problem => {
    const kind = (error instanceof ApiError && kinds[error.code]) || 'failed';
    say({ ok: false, text: data.d.problems[kind] });
    if (kind === 'conflict' || kind === 'decided') reload();
    return kind;
  };
}
