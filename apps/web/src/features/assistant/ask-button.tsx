'use client';

import type { ReactNode } from 'react';
import { fill, formatNumber } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { useNewHomes } from './assistant';
import { AssistantMark } from './mark';
import { openAssistant } from './store';

interface AskButtonProps {
  locale: Locale;
  /** "{n} new", read out when the person's alerts found something. */
  news: string;
  /** Around the mark. */
  markClassName?: string;
  className?: string;
  /** Its name, shown or for screen readers. */
  children: ReactNode;
}

/** Phones and tablets: the assistant's mark in a bottom bar, with a dot when there is news. */
export function AskButton({ locale, news, markClassName, className, children }: AskButtonProps) {
  const fresh = useNewHomes();
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={(event) => {
        // Safari leaves a tapped button unfocused, and closing the panel returns to this one.
        event.currentTarget.focus();
        openAssistant();
      }}
      className={className}
    >
      <span className={markClassName}>
        <span className="relative">
          <AssistantMark className="size-6" />
          {fresh > 0 && (
            <span
              aria-hidden="true"
              className="absolute -top-0.5 -right-1 size-2.5 rounded-full bg-fresh-dot"
            />
          )}
        </span>
      </span>
      {children}
      {fresh > 0 && (
        <span className="sr-only">, {fill(news, { n: formatNumber(fresh, locale) })}</span>
      )}
    </button>
  );
}
