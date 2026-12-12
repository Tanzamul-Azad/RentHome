'use client';

import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { fill, formatNumber } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import { cn } from '@renthome/ui/cn';
import { chipBase, chipState } from './chip';
import type { Facet, SheetChoice } from './facet-count';

const loadDialog = () => import('./filter-sheet-dialog');
const FilterSheetDialog = lazy(loadDialog);

export interface SheetOption {
  value: string;
  label: string;
}

export interface SheetText {
  open: string;
  active: string;
  close: string;
  area: string;
  budget: string;
  features: string;
  audience: string;
  by: string;
  clear: string;
  showOne: string;
  showMany: string;
}

export interface FilterSheetProps {
  locale: Locale;
  /** The search path without a query. */
  base: string;
  /** Params the sheet keeps as they are (type, sort, unknown), already encoded. */
  keep: string;
  initial: SheetChoice;
  facets: Facet[];
  audiences: SheetOption[];
  areas: SheetOption[];
  budgets: SheetOption[];
  features: SheetOption[];
  text: SheetText;
}

/**
 * Phone filters: a button now, and a bottom sheet (loaded on first open, or when the phone is idle)
 * that counts matches as you choose, then navigates once on "Show N places".
 */
export function FilterSheet(props: FilterSheetProps) {
  const { locale, initial, text } = props;
  const trigger = useRef<HTMLButtonElement>(null);
  // Each open mounts the sheet afresh, starting from the filters in the address.
  const [opened, setOpened] = useState(0);

  useEffect(() => {
    if (!window.matchMedia('(max-width: 767px)').matches) return;
    const preload = () => void loadDialog();
    if ('requestIdleCallback' in window) {
      const id = requestIdleCallback(preload);
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(preload, 2000);
    return () => clearTimeout(id);
  }, []);

  const active =
    (initial.area ? 1 : 0) +
    (initial.max ? 1 : 0) +
    (initial.audience ? 1 : 0) +
    (initial.by ? 1 : 0) +
    initial.has.length;

  return (
    <>
      <button
        ref={trigger}
        type="button"
        onClick={() => setOpened((n) => n + 1)}
        aria-haspopup="dialog"
        className={cn(chipBase, chipState(active > 0), 'h-11 md:hidden')}
      >
        <SlidersHorizontal aria-hidden="true" className="size-4" strokeWidth={1.75} />
        {text.open}
        {active > 0 && (
          <>
            <span
              aria-hidden="true"
              className="inline-grid size-5 place-items-center rounded-full bg-navy text-xs text-canvas tabular-nums"
            >
              {formatNumber(active, locale)}
            </span>
            <span className="sr-only">{`, ${fill(text.active, { n: formatNumber(active, locale) })}`}</span>
          </>
        )}
      </button>
      {opened > 0 && (
        <Suspense fallback={null}>
          <FilterSheetDialog key={opened} {...props} trigger={trigger} />
        </Suspense>
      )}
    </>
  );
}
