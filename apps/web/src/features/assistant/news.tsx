import Link from 'next/link';
import { BellRing } from 'lucide-react';
import type { Alert } from '@findspace/contracts';
import { fill, formatNumber } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { markAlertSeen } from '@/features/saved/alerts-store';
import { sentenceOf } from './say';
import type { AssistantText } from './text';

interface NewsProps {
  alerts: readonly Alert[];
  locale: Locale;
  text: AssistantText;
  onLeave: () => void;
}

/** What the person's alerts found since they last looked. One new home opens by itself. */
export function News({ alerts, locale, text, onLeave }: NewsProps) {
  const t = text.a.news;
  return (
    <ul className="grid grid-cols-1 gap-2">
      {alerts.map((alert) => {
        const [only, ...others] = alert.newPlaces;
        return (
          <li
            key={alert.id}
            className="relative flex items-start gap-3 rounded-md bg-fresh-bg p-4 hover:bg-tint-mint"
          >
            <BellRing
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-fresh-ink"
              strokeWidth={1.75}
            />
            <span className="min-w-0">
              <Link
                href={
                  others.length === 0
                    ? `/${locale}/listing/${only}`
                    : `/${locale}/search?${alert.query}`
                }
                onClick={() => {
                  markAlertSeen(alert);
                  onLeave();
                }}
                className="font-medium after:absolute after:inset-0 after:rounded-md"
              >
                {others.length === 0
                  ? t.one
                  : fill(t.many, { n: formatNumber(others.length + 1, locale) })}
              </Link>
              <span className="mt-0.5 block text-sm text-muted">
                {sentenceOf(alert.query, locale, text)}
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
