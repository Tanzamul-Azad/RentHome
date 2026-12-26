import type { ComponentProps } from 'react';
import { ChevronDown } from 'lucide-react';
import { ProfileAvatar } from './profile-avatar';
import type { SessionUser } from '@findspace/contracts';
import type { Dictionary } from '@/i18n/dictionary';
import { pill } from './pill';

interface AccountChipProps extends ComponentProps<'button'> {
  user: SessionUser;
  t: Dictionary['nav']['account'];
  /** "2 new": messages not read yet, shown as a dot. */
  waiting: string | null;
}

/** The signed-in person's initial and first name: the account menu's button. */
export function AccountChip({ user, t, waiting, className, ...props }: AccountChipProps) {
  return (
    <button
      type="button"
      className={`${pill} min-w-0 gap-2 border border-line-strong bg-surface pl-1.5 text-ink hover:border-ink data-[state=open]:border-ink lg:pl-1.5 ${className ?? ''}`}
      {...props}
    >
      <span className="relative size-8 shrink-0 text-sm">
        <ProfileAvatar name={user.firstName} path={user.avatarPath} />
        {waiting && (
          <span className="absolute -top-0.5 -right-0.5 size-3 rounded-full border-2 border-surface bg-accent">
            <span className="sr-only">
              {t.messages}: {waiting}
            </span>
          </span>
        )}
      </span>
      <span className="max-w-28 truncate max-[380px]:sr-only">
        {user.firstName && <span className="sr-only">{t.menu}: </span>}
        {user.firstName ?? t.open}
      </span>
      <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted" strokeWidth={1.75} />
    </button>
  );
}
