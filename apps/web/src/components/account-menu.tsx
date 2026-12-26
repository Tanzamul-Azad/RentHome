'use client';

import Link from 'next/link';
import {
  Building2,
  ListChecks,
  LogOut,
  MessageCircle,
  UserRound,
  UserRoundPen,
} from 'lucide-react';
import type { SessionUser } from '@findspace/contracts';
import type { Locale } from '@findspace/i18n/locales';
import { MenuAction, MenuLink, MenuPopover, MenuSeparator } from '@findspace/ui/menu-popover';
import { toast } from '@findspace/ui/toast';
import { fill, formatNumber } from '@findspace/i18n/format';
import { signOut } from '@/features/auth/session';
import { useUnread } from '@/features/messages/unread';
import type { Dictionary } from '@/i18n/dictionary';
import { AccountChip } from './account-chip';

interface AccountMenuProps {
  locale: Locale;
  user: SessionUser;
  t: Dictionary['nav']['account'];
}

/** Loaded only for signed-in people, so public pages do not carry the menu code. */
export default function AccountMenu({ locale, user, t }: AccountMenuProps) {
  const unread = useUnread();
  const waiting = unread > 0 ? fill(t.newMessages, { n: formatNumber(unread, locale) }) : null;
  return (
    <MenuPopover
      label={user.phoneMasked ?? user.email}
      trigger={<AccountChip user={user} t={t} waiting={waiting} />}
    >
      {!user.profileComplete && (
        <>
          <MenuLink>
            <Link href={`/${locale}/signin?step=about`}>
              <UserRoundPen aria-hidden="true" className="text-navy" strokeWidth={1.75} />
              {t.finish}
            </Link>
          </MenuLink>
          <MenuSeparator />
        </>
      )}
      <MenuLink>
        <Link href={`/${locale}/me`}>
          <UserRound aria-hidden="true" className="text-navy" strokeWidth={1.75} />
          {t.settings}
        </Link>
      </MenuLink>
      <MenuLink>
        <Link href={`/${locale}/messages`}>
          <MessageCircle aria-hidden="true" className="text-navy" strokeWidth={1.75} />
          {t.messages}
          {waiting && <span className="ml-auto text-sm text-accent">{waiting}</span>}
        </Link>
      </MenuLink>
      <MenuLink>
        <Link href={`/${locale}/host`}>
          <Building2 aria-hidden="true" className="text-navy" strokeWidth={1.75} />
          {t.host}
        </Link>
      </MenuLink>
      {user.staff.length > 0 && (
        <MenuLink>
          <Link href={`/${locale}/admin`}>
            <ListChecks aria-hidden="true" className="text-navy" strokeWidth={1.75} />
            {t.desk}
          </Link>
        </MenuLink>
      )}
      <MenuAction
        onSelect={async () => {
          if (!(await signOut())) {
            toast(t.signOutFailed);
            return;
          }
          toast(t.signedOut);
        }}
      >
        <LogOut aria-hidden="true" className="text-muted" strokeWidth={1.75} />
        {t.signOut}
      </MenuAction>
    </MenuPopover>
  );
}
