import { cn } from './cn';

interface FreshChipProps {
  label: string;
  /** Pulse only for confirmations under 24 hours old; it runs three times and stops. */
  pulse?: boolean;
  className?: string;
}

/** Freshness: when the lister last confirmed the place is still vacant. */
export function FreshChip({ label, pulse = false, className }: FreshChipProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-fresh-bg py-1 pr-3 pl-2.5 text-[13px] font-medium text-fresh-ink',
        className,
      )}
    >
      <span aria-hidden="true" className="relative size-[7px] rounded-full bg-fresh-dot">
        {pulse && (
          <span className="absolute -inset-1 animate-fresh-pulse rounded-full border-[1.5px] border-fresh-dot" />
        )}
      </span>
      {label}
    </span>
  );
}
