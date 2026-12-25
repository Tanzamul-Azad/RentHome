'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface TabLinkProps {
  href: string;
  home: string;
  className: string;
  children: ReactNode;
}

/** A tab that marks itself when its section is open. */
export function TabLink({ href, home, className, children }: TabLinkProps) {
  const pathname = usePathname();
  const current =
    pathname === href || (href !== home && pathname !== null && pathname.startsWith(`${href}/`));
  return (
    <Link href={href} aria-current={current ? 'page' : undefined} className={className}>
      {children}
    </Link>
  );
}
