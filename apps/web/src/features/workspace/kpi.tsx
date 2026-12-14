import type { LucideIcon } from 'lucide-react';
import { cn } from '@renthome/ui/cn';

export type KpiTone = 'mint' | 'blush' | 'sky' | 'midnight' | 'amber';

const tones: Record<KpiTone, { ground: string; value: string; hint: string }> = {
  mint: { ground: 'bg-tint-mint', value: 'text-fresh-ink', hint: 'text-navy' },
  blush: { ground: 'bg-accent-soft', value: 'text-accent', hint: 'text-navy' },
  sky: { ground: 'bg-tint-sky', value: 'text-navy', hint: 'text-navy' },
  amber: { ground: 'bg-warn-bg', value: 'text-warn-ink', hint: 'text-warn-ink' },
  midnight: {
    ground: 'bg-linear-160 from-midnight to-midnight-2',
    value: 'text-on-midnight',
    hint: 'text-on-midnight-muted',
  },
};

// Phones: Bangla labels wrap to two lines in a half-width tile and need the Bangla line height.
const bnLeading = 'max-sm:[&:lang(bn)]:leading-[1.6]';

export interface Kpi {
  id: string;
  label: string;
  value: string;
  hint: string;
  tone: KpiTone;
  icon?: LucideIcon;
  /** Makes the tile a button, for example to filter the list below. */
  onSelect?: () => void;
  selected?: boolean;
}

/** A row of figures, each on its own ground so they never read as one block of text. */
export function KpiRow({ label, items }: { label: string; items: Kpi[] }) {
  return (
    <section
      aria-label={label}
      className={cn(
        'mb-6 grid grid-cols-2 gap-2.5 sm:mb-8 sm:gap-3 xl:gap-4',
        // An odd tile out on phones takes the full row; from md every tile shares one row.
        items.length % 2 && 'max-md:[&>*:last-child]:col-span-2',
        items.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-4',
      )}
    >
      {items.map((item, index) => {
        const tone = tones[item.tone];
        const Icon = item.icon;
        const body = (
          <>
            <span
              className={cn(
                'flex items-start justify-between gap-2 text-sm leading-snug font-medium',
                bnLeading,
                tone.hint,
              )}
            >
              {item.label}
              {Icon && (
                <Icon
                  size={18}
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className={cn('shrink-0 max-sm:hidden', tone.value)}
                />
              )}
            </span>
            {/* Phones: the figure shrinks with the screen so a lakh-sized total still fits its tile. */}
            <span
              className={cn(
                'mt-2 block text-[clamp(1.375rem,7.5vw,1.75rem)] leading-none font-normal tracking-tight whitespace-nowrap tabular-nums sm:mt-3 sm:text-[2.5rem] md:text-[1.75rem] xl:text-[2.25rem]',
                tone.value,
              )}
            >
              {item.value}
            </span>
            <span
              className={cn(
                'mt-2 block text-xs leading-snug sm:mt-3 sm:text-sm',
                bnLeading,
                tone.hint,
              )}
            >
              {item.hint}
            </span>
          </>
        );
        const style = { animationDelay: `${index * 60}ms` };
        const tile = cn(
          'flex min-w-0 flex-col rounded-md p-3.5 text-left motion-safe:animate-rise-in sm:min-h-32 sm:p-5 md:p-4 xl:p-5',
          tone.ground,
          item.tone === 'midnight' && 'text-on-midnight',
        );
        return item.onSelect ? (
          <button
            key={item.id}
            type="button"
            aria-pressed={item.selected}
            onClick={item.onSelect}
            style={style}
            className={cn(
              tile,
              'ring-navy ring-offset-2 ring-offset-canvas aria-pressed:ring-2 motion-safe:transition-transform motion-safe:hover:-translate-y-0.5',
            )}
          >
            {body}
          </button>
        ) : (
          <div key={item.id} className={tile} style={style}>
            {body}
          </div>
        );
      })}
    </section>
  );
}
