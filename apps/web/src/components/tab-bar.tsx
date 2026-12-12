'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CircleHelp, Heart, House, HousePlus, Search, type LucideIcon } from 'lucide-react';
import type { Locale } from '@renthome/i18n/locales';
import { cn } from '@renthome/ui/cn';
import styles from './tab-bar.module.css';

export interface TabBarText {
  label: string;
  home: string;
  search: string;
  saved: string;
  list: string;
  help: string;
}

interface Tab {
  href: string;
  label: string;
  icon: LucideIcon;
}

function tabs(locale: Locale, t: TabBarText): Tab[] {
  return [
    { href: `/${locale}`, label: t.home, icon: House },
    { href: `/${locale}/search`, label: t.search, icon: Search },
    { href: `/${locale}/me/saved`, label: t.saved, icon: Heart },
    { href: `/${locale}/list`, label: t.list, icon: HousePlus },
    { href: `/${locale}/help`, label: t.help, icon: CircleHelp },
  ];
}

const isCurrent = (pathname: string | null, href: string, home: string) =>
  pathname !== null &&
  (href === home ? pathname === home : pathname === href || pathname.startsWith(`${href}/`));

interface TabBarProps {
  locale: Locale;
  t: TabBarText;
}

/**
 * Phones and tablets: the main sections as icon tabs in the thumb zone, above the home indicator.
 * Named for the view transition so the page animating under it never paints over it.
 */
export function TabBar(props: TabBarProps) {
  return <TabBarView {...props} pathname={usePathname()} />;
}

/**
 * The same tabs without knowing the current page (no tab marked current), for prerendering
 * pages whose address is only known at request time.
 */
export function TabBarView({ locale, t, pathname }: TabBarProps & { pathname: string | null }) {
  const home = `/${locale}`;

  return (
    <nav
      aria-label={t.label}
      data-bottom-bar="tabs"
      style={{ viewTransitionName: 'tab-bar' }}
      className={cn(
        styles.bar,
        'fixed inset-x-0 bottom-0 z-30 border-t border-line bg-canvas/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden',
      )}
    >
      <ul className="mx-auto grid h-14 max-w-lg grid-cols-5">
        {tabs(locale, t).map(({ href, label, icon: Icon }) => (
          <li key={href} className="min-w-0">
            <Link
              href={href}
              aria-current={isCurrent(pathname, href, home) ? 'page' : undefined}
              className="group flex h-full flex-col items-center justify-center gap-0.5 px-1 text-muted aria-[current=page]:text-ink"
            >
              <span className="inline-grid h-7 w-14 place-items-center rounded-full group-aria-[current=page]:bg-navy">
                <Icon
                  aria-hidden="true"
                  className="size-5 group-aria-[current=page]:text-canvas"
                  strokeWidth={1.5}
                />
              </span>
              <span className="max-w-full truncate text-xs leading-5 group-aria-[current=page]:font-medium">
                {label}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
