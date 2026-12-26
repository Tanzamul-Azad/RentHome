'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Bell } from 'lucide-react';
import type { Alert, SessionUser } from '@findspace/contracts';
import { parseSearchQuery } from '@findspace/contracts';
import { fill, formatNumber, listFormat } from '@findspace/i18n/format';
import { Button } from '@findspace/ui/button';
import { Skeleton } from '@findspace/ui/skeleton';
import { toast } from '@findspace/ui/toast';
import { savedAlerts } from '@/features/saved/alerts-store';
import { deleteAlert } from '@/features/saved/me-api';
import { useUserResource } from '@/features/saved/user-resource';
import { searchSentence } from '@/features/search/search-sentence';
import { newIdempotencyKey } from '@/lib/api';
import type { AccountProps } from './account-workspace';
import { Section } from './section';

/** Every alert the person turned on, each with the way to stop it. */
export function AlertsSection({ user, locale, text }: AccountProps & { user: SessionUser }) {
  const t = text.account.alerts;
  const a = text.sentence.search.alert;
  const alerts = useUserResource(savedAlerts, user.id);
  const [busy, setBusy] = useState<string>();
  const [failed, setFailed] = useState(false);

  const stop = async (alert: Alert) => {
    setBusy(alert.id);
    setFailed(false);
    try {
      await deleteAlert(alert.id, newIdempotencyKey());
      savedAlerts.update((all) => all.filter(({ id }) => id !== alert.id));
      toast.success(t.stopped);
    } catch {
      setFailed(true);
    } finally {
      setBusy(undefined);
    }
  };

  return (
    <Section ground="mint" title={t.title}>
      {failed && (
        <p role="alert" className="mt-2 text-accent">
          {t.failed}
        </p>
      )}
      {alerts.status === 'failed' ? (
        <div role="alert" className="mt-1 flex flex-wrap items-center gap-3">
          <p>{t.notLoaded}</p>
          <Button variant="secondary" onClick={() => savedAlerts.follow(user.id)}>
            {text.account.retry}
          </Button>
        </div>
      ) : alerts.status !== 'ready' ? (
        <Skeleton className="mt-3 h-16 rounded-md" />
      ) : alerts.data.length === 0 ? (
        <p className="mt-1 max-w-[52ch] text-[17px] text-muted">{t.none}</p>
      ) : (
        <ul className="mt-2 divide-y divide-ink/15">
          {alerts.data.map((alert) => {
            const query = parseSearchQuery(Object.fromEntries(new URLSearchParams(alert.query)));
            const sentence = searchSentence(query, locale, text.sentence);
            const channels = [
              ...(alert.channels.sms ? [a.smsShort] : []),
              ...(alert.channels.email ? [a.emailShort] : []),
            ];
            return (
              <li key={alert.id} className="flex items-center gap-4 py-3">
                <Bell
                  aria-hidden="true"
                  className="size-5 shrink-0 text-fresh-ink max-sm:hidden"
                  strokeWidth={1.75}
                />
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/${locale}/search?${alert.query}`}
                    className="text-[17px] underline-offset-4 hover:underline"
                  >
                    {sentence}
                  </Link>
                  {alert.newPlaces.length > 0 && (
                    <span className="ml-2 inline-block rounded-full bg-fresh-bg px-2.5 text-sm leading-6 text-fresh-ink">
                      {fill(t.new, { n: formatNumber(alert.newPlaces.length, locale) })}
                    </span>
                  )}
                  <p className="text-sm text-muted">
                    {fill(a.onDetail, {
                      frequency: a[alert.frequency],
                      channels: listFormat(locale).format(channels),
                    })}
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="md"
                  aria-label={fill(t.stopLabel, { search: sentence })}
                  loading={busy === alert.id}
                  loadingText={t.stop}
                  onClick={() => void stop(alert)}
                >
                  {t.stop}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}
