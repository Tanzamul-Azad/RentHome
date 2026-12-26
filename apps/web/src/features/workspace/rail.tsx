import { useState } from 'react';
import { Ellipsis, type LucideIcon } from 'lucide-react';
import { formatNumber } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { cn } from '@findspace/ui/cn';
import { Dialog, DialogContent, DialogTrigger } from '@findspace/ui/dialog';

export interface RailSection<K extends string> {
  id: K;
  icon: LucideIcon;
  label: string;
  /** How many things in it wait for the person. */
  count?: number;
}

/** One section in the rail, and the button that folds it. */
export const railItem =
  'flex min-h-12 items-center justify-center gap-x-2 rounded-sm px-1 py-2 text-sm hover:bg-subtle md:text-on-midnight-muted md:hover:bg-canvas/10 md:hover:text-canvas md:focus-visible:outline-canvas md:max-lg:gap-x-3.5 max-md:flex-col max-md:gap-y-0.5 max-md:py-1.5 max-md:text-[0.8125rem] lg:flex-col lg:gap-y-1 lg:text-center lg:text-xs lg:leading-tight @min-[12rem]/rail:lg:flex-row @min-[12rem]/rail:lg:justify-start @min-[12rem]/rail:lg:gap-3 @min-[12rem]/rail:lg:px-3 @min-[12rem]/rail:lg:text-left @min-[12rem]/rail:lg:text-base';

const badge =
  'grid place-items-center rounded-full bg-accent font-medium text-canvas tabular-nums in-[[aria-current]]:bg-sun in-[[aria-current]]:text-ink md:bg-sun md:text-ink';

/** A section's icon with how many things in it wait for the person. */
export function RailIcon({
  icon: Icon,
  count,
  locale,
}: {
  icon: LucideIcon;
  count: number | undefined;
  locale: Locale;
}) {
  return (
    // On the icon's corner; at the end of the row while the rail is open.
    <span className="relative @min-[12rem]/rail:lg:contents">
      <Icon aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.6} />
      {!!count && (
        <span
          className={cn(
            badge,
            'absolute -top-2 left-3 h-4.5 min-w-4.5 px-1 text-[0.6875rem]/none @min-[12rem]/rail:lg:static @min-[12rem]/rail:lg:order-1 @min-[12rem]/rail:lg:ml-auto @min-[12rem]/rail:lg:h-5.5 @min-[12rem]/rail:lg:min-w-5.5 @min-[12rem]/rail:lg:px-1.5 @min-[12rem]/rail:lg:text-xs/none',
          )}
        >
          {formatNumber(count, locale)}
        </span>
      )}
    </span>
  );
}

/** Phones: the last place in the bottom bar, which opens the sections that did not fit in it. */
export function MoreSections<K extends string>({
  sections,
  active,
  select,
  t,
  locale,
}: {
  sections: RailSection<K>[];
  active: K;
  select: (id: K) => void;
  t: { more: string; close: string };
  locale: Locale;
}) {
  const [open, setOpen] = useState(false);
  const waiting = sections.reduce((sum, { count = 0 }) => sum + count, 0);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        aria-current={sections.some(({ id }) => id === active) ? 'true' : undefined}
        className={cn(railItem, 'aria-current:bg-navy aria-current:text-canvas md:hidden')}
      >
        <RailIcon icon={Ellipsis} count={waiting} locale={locale} />
        {t.more}
      </DialogTrigger>
      <DialogContent title={t.more} closeLabel={t.close}>
        <ul className="-mx-2 grid gap-1">
          {sections.map(({ id, icon: Icon, label, count }) => (
            <li key={id}>
              <button
                type="button"
                aria-current={id === active ? 'page' : undefined}
                className="flex min-h-14 w-full items-center gap-4 rounded-sm px-3 text-left hover:bg-subtle aria-[current=page]:bg-navy aria-[current=page]:text-canvas"
                onClick={() => {
                  setOpen(false);
                  select(id);
                }}
              >
                <Icon aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.6} />
                {label}
                {!!count && (
                  <span className={cn(badge, 'ml-auto h-6 min-w-6 px-1.5 text-xs/none')}>
                    {formatNumber(count, locale)}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
