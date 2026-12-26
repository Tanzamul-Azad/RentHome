'use client';

import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Bell, BellRing } from 'lucide-react';
import type { Alert } from '@findspace/contracts';
import { fill, listFormat } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { Button } from '@findspace/ui/button';
import { cn } from '@findspace/ui/cn';
import { sessionKnown, useSession } from '@/features/auth/session';
import type { Dictionary } from '@/i18n/dictionary';
import { useUserResource } from './user-resource';
import { clearAlertRequest, markAlertSeen, savedAlerts, useAlertRequest } from './alerts-store';
import { openSignInPrompt } from './sign-in-prompt';

const AlertDialog = lazy(() => import('./alert-dialog'));

const round =
  'max-lg:size-11 max-lg:justify-center max-lg:rounded-full max-lg:border max-lg:border-line-strong max-lg:bg-surface max-lg:px-0';

export type AlertText = Dictionary['search']['alert'];

interface AlertButtonProps {
  /** The search as URL parameters, without paging or sort: what the alert watches. */
  query: string;
  /** The search as a sentence ("Seats in Rampura, up to ৳7,000 a month"). */
  sentence: string;
  locale: Locale;
  t: AlertText;
  /** The one button on the page that opens when the page asks (after sign-in). */
  answersRequests?: boolean;
  /** The search's own address, for a button shown on another page. */
  at?: string;
  /** Below 1024 px, a round bell; its words stay for screen readers. */
  compact?: boolean;
  className?: string;
}

/** "Alert me about new places like these", or, once on, what the alert does and a way to change it. */
export function AlertButton({
  query,
  sentence,
  locale,
  t,
  answersRequests = false,
  at,
  compact = false,
  className,
}: AlertButtonProps) {
  const user = useSession();
  const alerts = useUserResource(savedAlerts, user === undefined ? undefined : (user?.id ?? null));
  const alert = alerts.data.find((one) => one.query === query) ?? null;
  const [opened, setOpened] = useState(false);
  const requested = useAlertRequest();
  const open = opened || (answersRequests && requested);
  const wrapper = useRef<HTMLDivElement>(null);
  const close = () => {
    setOpened(false);
    if (answersRequests) clearAlertRequest();
  };

  // On the search's own page, what the alert found is in front of the person.
  useEffect(() => {
    if (answersRequests && alert && alert.newPlaces.length > 0) markAlertSeen(alert);
  }, [answersRequests, alert]);

  const start = async () => {
    const who = user === undefined ? await sessionKnown() : user;
    if (!who) openSignInPrompt({ reason: 'alert', intent: { alert: '1' }, at });
    else setOpened(true);
  };

  return (
    <div ref={wrapper} className={className}>
      {alert ? (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span
            className={cn(
              'inline-flex items-center gap-2 font-medium text-navy',
              compact && 'max-lg:sr-only',
            )}
          >
            <BellRing aria-hidden="true" className="size-5" strokeWidth={1.75} />
            {t.on}
          </span>
          <span className={cn('text-sm text-muted', compact && 'max-lg:sr-only')}>
            {describe(alert, locale, t)}
          </span>
          <button
            type="button"
            onClick={() => void start()}
            className={cn(
              'inline-flex min-h-11 items-center text-sm font-medium text-navy underline underline-offset-4',
              compact && round,
            )}
          >
            {compact && (
              <BellRing aria-hidden="true" className="size-5 lg:hidden" strokeWidth={1.75} />
            )}
            <span className={compact ? 'max-lg:sr-only' : undefined}>{t.change}</span>
          </button>
        </p>
      ) : (
        <Button
          variant="secondary"
          size="md"
          onClick={() => void start()}
          className={cn(
            'bg-surface',
            compact
              ? round
              : // Full width in thumb reach; long Bangla labels wrap instead of overflowing.
                'max-md:h-auto max-md:min-h-11 max-md:w-full max-md:py-2.5 max-md:whitespace-normal',
          )}
        >
          <Bell aria-hidden="true" strokeWidth={1.75} />
          <span className={compact ? 'max-lg:sr-only' : undefined}>{t.button}</span>
        </Button>
      )}
      {open && user && (
        <Suspense fallback={null}>
          <AlertDialog
            user={user}
            query={query}
            sentence={sentence}
            at={at}
            current={alert}
            t={t}
            onClose={close}
            // This alert's button, which reads "Change" once the alert is on.
            returnFocusTo={() => wrapper.current?.querySelector('button')}
          />
        </Suspense>
      )}
    </div>
  );
}

function describe(alert: Alert, locale: Locale, t: AlertText): string {
  const channels = [alert.channels.sms && t.smsShort, alert.channels.email && t.emailShort].filter(
    (name): name is string => Boolean(name),
  );
  return fill(t.onDetail, {
    frequency: alert.frequency === 'instant' ? t.instant : t.daily,
    channels: listFormat(locale).format(channels),
  });
}
