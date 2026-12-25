'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession } from '@/features/auth/session';

interface TabLinkProps {
  href: string;
  home: string;
  /** Opens on what a signed-in person told us they look for. */
  own?: boolean | undefined;
  className: string;
  children: ReactNode;
}

/** A tab that marks itself when its section is open. */
export function TabLink({ href, home, own, className, children }: TabLinkProps) {
  const pathname = usePathname();
  const search = useSession()?.search;
  const current =
    pathname === href || (href !== home && pathname !== null && pathname.startsWith(`${href}/`));
  return (
    <Link
      href={own && search ? `${href}?${search}` : href}
      aria-current={current ? 'page' : undefined}
      className={className}
    >
      {children}
    </Link>
  );
}
