import { useId, type ReactNode } from 'react';
import { cn } from '@renthome/ui/cn';

const grounds = {
  white: 'border border-line-strong bg-surface shadow-rest',
  sky: 'bg-tint-sky',
  mint: 'bg-tint-mint',
  mist: 'bg-tint-mist',
} as const;

/** One kind of information on the account page, on a ground of its own. */
export function Section({
  title,
  ground,
  action,
  children,
}: {
  title: string;
  ground: keyof typeof grounds;
  /** Sits beside the heading ("Change"). */
  action?: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={cn('rounded-lg p-5 md:p-8', grounds[ground])}>
      <div className="flex min-h-11 items-center justify-between gap-4">
        <h2 id={id} className="text-xl tracking-[-0.02em] md:text-2xl">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
