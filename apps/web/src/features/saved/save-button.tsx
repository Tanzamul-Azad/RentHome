'use client';

import { useEffect } from 'react';
import { Heart } from 'lucide-react';
import { fill } from '@findspace/i18n/format';
import { cn } from '@findspace/ui/cn';
import { sessionKnown, useSession } from '@/features/auth/session';
import type { Dictionary } from '@/i18n/dictionary';
import { savedPlaces } from './saved-store';
import { openSignInPrompt } from './sign-in-prompt';
import { useUserResource } from './user-resource';

const loadActions = () => import('./save-actions');

interface SaveButtonProps {
  id: string;
  /** What is saved, for the button's name ("Save Seat in East Rampura"). */
  place: string;
  t: Dictionary['search']['save'];
  /** Beside a photo instead of on it: no disc behind the heart. */
  plain?: boolean;
  className?: string;
}

/**
 * The heart on a place. It fills at once and changes back if the server says no. Signed out, it
 * asks to sign in and the place is saved on return (`?save=<id>`).
 */
export function SaveButton({ id, place, t, plain = false, className }: SaveButtonProps) {
  const user = useSession();
  const saved = useUserResource(savedPlaces, user === undefined ? undefined : (user?.id ?? null));
  const on = saved.data.has(id);

  useEffect(() => {
    if (user) void loadActions();
  }, [user]);

  const toggle = async () => {
    const who = user === undefined ? await sessionKnown() : user;
    if (!who) {
      openSignInPrompt({ reason: 'save', intent: { save: id } });
      return;
    }
    const { saveOrRemove } = await loadActions();
    await saveOrRemove(id, !on, t);
  };

  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={fill(t.label, { place })}
      onClick={() => void toggle()}
      className={cn(
        'z-10 grid size-11 place-items-center rounded-full text-ink',
        plain
          ? 'hover:bg-subtle'
          : 'bg-surface/90 shadow-sm shadow-ink/20 backdrop-blur-sm hover:bg-surface',
        className,
      )}
    >
      <Heart
        aria-hidden="true"
        strokeWidth={1.75}
        className={cn('size-5', on && 'animate-pop fill-accent text-accent')}
      />
    </button>
  );
}
