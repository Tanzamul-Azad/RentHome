import type { ComponentProps } from 'react';
import { ChevronDown } from 'lucide-react';
import { ProfileAvatar } from './profile-avatar';
import type { SessionUser } from '@renthome/contracts';
import type { Dictionary } from '@/i18n/dictionary';

export const pill =
  'inline-flex h-11 items-center rounded-full px-4 text-sm font-medium whitespace-nowrap lg:px-5';

interface AccountChipProps extends ComponentProps<'button'> {
  user: SessionUser;
  t: Dictionary['nav']['account'];
}

/** The signed-in person's initial and first name: the account menu's button. */
export function AccountChip({ user, t, className, ...props }: AccountChipProps) {
  return (
    <button
      type="button"
      className={`${pill} gap-2 border border-line-strong bg-surface pl-1.5 hover:border-ink data-[state=open]:border-ink lg:pl-1.5 ${className ?? ''}`}
      {...props}
    >
      <span className="size-8 shrink-0 text-sm">
        <ProfileAvatar name={user.firstName} path={user.avatarPath} />
      </span>
      <span className="max-w-28 truncate">
        {user.firstName && <span className="sr-only">{t.menu}: </span>}
        {user.firstName ?? t.open}
      </span>
      <ChevronDown aria-hidden="true" className="size-4 text-muted" strokeWidth={1.75} />
    </button>
  );
}
