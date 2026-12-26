import { Suspense } from 'react';
import Link from 'next/link';
import { Heart, House, HousePlus, Search, type LucideIcon } from 'lucide-react';
import type { Locale } from '@findspace/i18n/locales';
import { cn } from '@findspace/ui/cn';
import { AskButton } from '@/features/assistant/ask-button';
import { TabLink } from './tab-link';
import styles from './tab-bar.module.css';

export interface TabBarText {
  label: string;
  home: string;
  search: string;
  saved: string;
  list: string;
  ask: string;
}

interface Tab {
  href: string;
  label: string;
  icon: LucideIcon;
  own?: boolean;
}

function tabs(locale: Locale, t: TabBarText): Tab[] {
  return [
    { href: `/${locale}`, label: t.home, icon: House },
    { href: `/${locale}/search`, label: t.search, icon: Search, own: true },
    { href: `/${locale}/me/saved`, label: t.saved, icon: Heart },
    { href: `/${locale}/list`, label: t.list, icon: HousePlus },
  ];
}

const tabStyles =
  'group flex h-full flex-col items-center justify-center gap-0.5 px-1 text-muted max-sm:px-0 aria-[current=page]:text-ink';

/**
 * Phones and tablets: the main sections as icon tabs in the thumb zone, above the home indicator,
 * and the assistant, which opens over the page and so sits on a tint of its own.
 * Named for the view transition so the page animating under it never paints over it. Only the links
 * run in the browser; until the address is known (pages prerendered without it) no tab is marked.
 */
export function TabBar({ locale, t, news }: { locale: Locale; t: TabBarText; news: string }) {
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
        {tabs(locale, t).map(({ href, label, icon: Icon, own }) => {
          const face = (
            <>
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
            </>
          );
          return (
            <li key={href} className="min-w-0">
              <Suspense
                fallback={
                  <Link href={href} className={tabStyles}>
                    {face}
                  </Link>
                }
              >
                <TabLink href={href} home={home} own={own} className={tabStyles}>
                  {face}
                </TabLink>
              </Suspense>
            </li>
          );
        })}
        <li className="min-w-0">
          <AskButton
            locale={locale}
            news={news}
            className={cn(tabStyles, 'w-full')}
            markClassName="inline-grid h-7 w-14 place-items-center rounded-full bg-tint-sky text-navy"
          >
            <span className="max-w-full truncate text-xs leading-5">{t.ask}</span>
          </AskButton>
        </li>
      </ul>
    </nav>
  );
}
