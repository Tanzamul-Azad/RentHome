'use client';

import { lazy, Suspense, type ComponentType } from 'react';
import { usePathname } from 'next/navigation';
import { fill, formatNumber } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { cn } from '@findspace/ui/cn';
import { useSession } from '@/features/auth/session';
import { savedAlerts } from '@/features/saved/alerts-store';
import { useUserResource } from '@/features/saved/user-resource';
import type { Dictionary } from '@/i18n/dictionary';
import styles from './assistant.module.css';
import { AssistantMark } from './mark';
import { openAssistant, useAssistantOpen } from './store';

/** The panel with its words, one per language, loaded on first open. */
const panel = (locale: Locale) =>
  lazy(async (): Promise<{ default: ComponentType }> => {
    const [{ Panel }, text] = await Promise.all([
      import('./panel'),
      import('./text').then(({ loadText }) => loadText[locale]()),
    ]);
    return { default: () => <Panel locale={locale} text={text} /> };
  });
const panels: Record<Locale, ComponentType> = { bn: panel('bn'), en: panel('en') };

interface AssistantProps {
  locale: Locale;
  t: Dictionary['common']['ask'];
  /** On the landing the button waits until the hero, which has its own way in, has scrolled by. */
  late?: boolean;
}

/** The button in the corner (wide screens; phones have it in the tab bar) and the panel it opens. */
export function Assistant({ locale, t, late = false }: AssistantProps) {
  const open = useAssistantOpen();
  const fresh = useNewHomes();
  const Panel = panels[locale];
  // In a conversation the corner holds the Send button.
  const aside = usePathname().startsWith(`/${locale}/messages`);
  return (
    <>
      <button
        type="button"
        onClick={() => openAssistant()}
        className={cn(
          'fixed right-5 bottom-5 z-30 inline-flex h-13 items-center gap-2.5 rounded-full bg-midnight pr-5 pl-4 text-[15px] font-medium text-on-midnight shadow-float hover:bg-midnight-2 max-lg:hidden',
          late && styles.late,
          (open || aside) && 'invisible',
        )}
      >
        <AssistantMark className="size-6" />
        {t.open}
        {fresh > 0 && (
          <span className="rounded-full bg-fresh-bg px-2 text-[13px] leading-6 text-fresh-ink">
            {fill(t.news, { n: formatNumber(fresh, locale) })}
          </span>
        )}
      </button>
      {open && (
        <Suspense fallback={null}>
          <Panel />
        </Suspense>
      )}
    </>
  );
}

/** Homes the person's alerts found that they have not looked at. */
export function useNewHomes(): number {
  const user = useSession();
  const alerts = useUserResource(savedAlerts, user === undefined ? undefined : (user?.id ?? null));
  return new Set(alerts.data.flatMap(({ newPlaces }) => newPlaces)).size;
}
