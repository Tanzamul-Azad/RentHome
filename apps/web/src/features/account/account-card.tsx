'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowUpRight, LogOut, Mail, Smartphone } from 'lucide-react';
import type { AccountDetails, SessionUser } from '@findspace/contracts';
import { fill } from '@findspace/i18n/format';
import { buttonStyles } from '@findspace/ui/button';
import { cn } from '@findspace/ui/cn';
import { toast } from '@findspace/ui/toast';
import { ProfileAvatar } from '@/components/profile-avatar';
import { GoogleMark } from '@/features/auth/google-mark';
import { signOut } from '@/features/auth/session';
import type { AccountProps } from './account-workspace';

/** Who is signed in and how, with the ways to their other pages. */
export function AccountCard({
  user,
  details,
  locale,
  text,
}: AccountProps & { user: SessionUser; details: AccountDetails }) {
  const { account: t, links } = text;
  const router = useRouter();
  const since = new Intl.DateTimeFormat(locale === 'bn' ? 'bn-BD' : 'en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Dhaka',
  }).format(new Date(details.since));
  const ways = [
    details.phoneMasked && { icon: <Smartphone strokeWidth={1.75} />, label: details.phoneMasked },
    details.google && { icon: <GoogleMark />, label: t.google },
    details.email && { icon: <Mail strokeWidth={1.75} />, label: details.email },
  ].filter((way) => !!way);
  const pages = [
    { href: `/${locale}/me/saved`, label: links.saved },
    { href: `/${locale}/messages`, label: links.messages },
    { href: `/${locale}/host`, label: links.host },
  ];
  return (
    <section className="overflow-hidden rounded-lg bg-midnight text-on-midnight lg:sticky lg:top-24">
      <div className="p-5 md:p-6">
        <div className="flex items-center gap-4">
          <span className="size-16 shrink-0 text-2xl">
            <ProfileAvatar name={details.firstName} path={user.avatarPath} />
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl leading-tight tracking-[-0.02em] break-words">
              {[details.firstName, details.lastName].filter(Boolean).join(' ') || t.title}
            </h1>
            <p className="mt-1 text-sm text-on-midnight-muted">{fill(t.since, { date: since })}</p>
          </div>
        </div>
        <h2 className="mt-6 text-sm text-on-midnight-muted">{t.ways}</h2>
        <ul className="mt-2 grid gap-2">
          {ways.map((way) => (
            <li key={way.label} className="flex items-center gap-3 text-[15px]">
              <span aria-hidden="true" className="[&_svg]:size-[18px]">
                {way.icon}
              </span>
              <span className="min-w-0 break-words">{way.label}</span>
            </li>
          ))}
        </ul>
        {!user.profileComplete && (
          <Link
            className={cn(buttonStyles({ variant: 'on-dark', block: true }), 'mt-6')}
            href={`/${locale}/signin?step=about&next=${encodeURIComponent(`/${locale}/me`)}`}
          >
            {links.finish}
          </Link>
        )}
      </div>
      <ul className="border-t border-on-midnight/15 px-5 py-2 md:px-6">
        {pages.map((page) => (
          <li key={page.href}>
            <Link
              href={page.href}
              className="flex min-h-12 items-center justify-between gap-3 text-[15px] hover:underline"
            >
              {page.label}
              <ArrowUpRight aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </Link>
          </li>
        ))}
        <li>
          <button
            type="button"
            className="flex min-h-12 w-full items-center justify-between gap-3 text-left text-[15px] hover:underline"
            onClick={async () => {
              if (!(await signOut())) {
                toast(links.signOutFailed);
                return;
              }
              toast(links.signedOut);
              router.push(`/${locale}`);
            }}
          >
            {links.signOut}
            <LogOut aria-hidden="true" className="size-4" strokeWidth={1.75} />
          </button>
        </li>
      </ul>
    </section>
  );
}
