import type { ReactNode } from 'react';
import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import { cn } from './cn';

export type NoticeTone = 'info' | 'success' | 'warning' | 'danger';

const tones: Record<NoticeTone, { box: string; Icon: typeof Info }> = {
  info: { box: 'bg-tint-sky text-navy', Icon: Info },
  success: { box: 'bg-fresh-bg text-fresh-ink', Icon: CircleCheck },
  warning: { box: 'bg-warn-bg text-warn-ink', Icon: TriangleAlert },
  danger: { box: 'bg-accent-soft text-accent', Icon: CircleAlert },
};

interface NoticeProps {
  tone?: NoticeTone;
  title?: ReactNode;
  children?: ReactNode;
  /** A button or link at the end ("Try again", "Send a new code"). */
  action?: ReactNode;
  /** Danger notices interrupt screen readers once; the rest are polite. */
  live?: boolean;
  className?: string;
}

/** A message inside the page: errors that need action, warnings, confirmations. Icon + text, never colour alone. */
export function Notice({
  tone = 'info',
  title,
  children,
  action,
  live = false,
  className,
}: NoticeProps) {
  const { box, Icon } = tones[tone];
  return (
    <div
      role={live ? (tone === 'danger' ? 'alert' : 'status') : undefined}
      className={cn('flex gap-3 rounded-md px-4 py-3.5 text-[15px]', box, className)}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" strokeWidth={1.75} />
      <div className="flex-1">
        {title && <p className="font-medium">{title}</p>}
        {children && <div className={cn(title && 'mt-0.5', 'text-ink/80')}>{children}</div>}
        {action && <div className="mt-2.5">{action}</div>}
      </div>
    </div>
  );
}
