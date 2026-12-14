'use client';

import { lazy, Suspense, useRef, useState } from 'react';
import { Bell, BellRing } from 'lucide-react';
import type { Alert } from '@renthome/contracts';
import { fill, listFormat } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import { Button } from '@renthome/ui/button';
import { sessionKnown, useSession } from '@/features/auth/session';
import type { Dictionary } from '@/i18n/dictionary';
import { useUserResource } from './user-resource';
import { clearAlertRequest, savedAlerts, useAlertRequest } from './alerts-store';
import { openSignInPrompt } from './sign-in-prompt';

const AlertDialog = lazy(() => import('./alert-dialog'));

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
  className?: string;
}

/** "Alert me about new places like these", or, once on, what the alert does and a way to change it. */
export function AlertButton({
  query,
  sentence,
  locale,
  t,
  answersRequests = false,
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
    // The dialog opens from code, so put focus back on this alert's button (now "Change" once on).
    requestAnimationFrame(() => wrapper.current?.querySelector('button')?.focus());
  };

  const start = async () => {
    const who = user === undefined ? await sessionKnown() : user;
    if (!who) openSignInPrompt({ reason: 'alert', intent: { alert: '1' } });
    else setOpened(true);
  };

  return (
    <div ref={wrapper} className={className}>
      {alert ? (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-2 font-medium text-navy">
            <BellRing aria-hidden="true" className="size-5" strokeWidth={1.75} />
            {t.on}
          </span>
          <span className="text-sm text-muted">{describe(alert, locale, t)}</span>
          <button
            type="button"
            onClick={() => void start()}
            className="inline-flex min-h-11 items-center text-sm font-medium text-navy underline underline-offset-4"
          >
            {t.change}
          </button>
        </p>
      ) : (
        <Button
          variant="secondary"
          size="md"
          onClick={() => void start()}
          // Full width in thumb reach on phones; long Bangla labels wrap instead of overflowing.
          className="bg-surface max-md:h-auto max-md:min-h-11 max-md:w-full max-md:py-2.5 max-md:whitespace-normal"
        >
          <Bell aria-hidden="true" strokeWidth={1.75} />
          {t.button}
        </Button>
      )}
      {open && user && (
        <Suspense fallback={null}>
          <AlertDialog
            user={user}
            query={query}
            sentence={sentence}
            current={alert}
            t={t}
            onClose={close}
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
