'use client';

import Link from 'next/link';
import { Building2, LogOut, UserRoundPen } from 'lucide-react';
import type { SessionUser } from '@renthome/contracts';
import type { Locale } from '@renthome/i18n/locales';
import { MenuAction, MenuLink, MenuPopover, MenuSeparator } from '@renthome/ui/menu-popover';
import { toast } from '@renthome/ui/toast';
import { signOut } from '@/features/auth/session';
import type { Dictionary } from '@/i18n/dictionary';
import { AccountChip } from './account-chip';

interface AccountMenuProps {
  locale: Locale;
  user: SessionUser;
  t: Dictionary['nav']['account'];
}

/** Loaded only for signed-in people, so public pages do not carry the menu code. */
export default function AccountMenu({ locale, user, t }: AccountMenuProps) {
  return (
    <MenuPopover label={user.phoneMasked ?? user.email} trigger={<AccountChip user={user} t={t} />}>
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
        <Link href={`/${locale}/host`}>
          <Building2 aria-hidden="true" className="text-navy" strokeWidth={1.75} />
          {t.host}
        </Link>
      </MenuLink>
      <MenuAction
        onSelect={async () => {
          await signOut();
          toast(t.signedOut);
        }}
      >
        <LogOut aria-hidden="true" className="text-muted" strokeWidth={1.75} />
        {t.signOut}
      </MenuAction>
    </MenuPopover>
  );
}
