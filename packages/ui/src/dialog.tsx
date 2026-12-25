'use client';

import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { Dialog as Primitive } from 'radix-ui';
import { cn } from './cn';

export const Dialog = Primitive.Root;
export const DialogTrigger = Primitive.Trigger;
export const DialogClose = Primitive.Close;

interface DialogContentProps {
  title: ReactNode;
  description?: ReactNode;
  /** The close button's name for screen readers ("Close"). */
  closeLabel: string;
  children?: ReactNode;
  /** Buttons at the bottom; on phones they stack full width. */
  actions?: ReactNode;
  className?: string;
  /**
   * Where focus goes on close when the dialog was opened from code rather than a DialogTrigger
   * (a heart that first asks to sign in). Without it focus would fall to the page. A function is
   * asked at that moment, for an opener that has been replaced meanwhile.
   */
  returnFocusTo?: HTMLElement | null | (() => HTMLElement | null | undefined);
}

/**
 * A modal: a bottom sheet on phones (thumb reach), a centred card from 640 px. Focus is trapped,
 * Escape and the close button dismiss it, and focus returns to whatever opened it.
 */
export function DialogContent({
  title,
  description,
  closeLabel,
  children,
  actions,
  className,
  returnFocusTo,
}: DialogContentProps) {
  return (
    <Primitive.Portal>
      <Primitive.Overlay className="fixed inset-0 z-50 bg-ink/45 data-[state=open]:animate-fade-in" />
      <Primitive.Content
        // Without a description, tell Radix so on purpose (it warns otherwise).
        {...(description ? {} : { 'aria-describedby': undefined })}
        onCloseAutoFocus={(event) => {
          const target = typeof returnFocusTo === 'function' ? returnFocusTo() : returnFocusTo;
          if (!target?.isConnected) return;
          event.preventDefault();
          target.focus();
        }}
        className={cn(
          'fixed inset-x-0 bottom-0 z-50 max-h-[88dvh] overflow-y-auto rounded-t-lg bg-surface px-5 pt-6 shadow-float',
          // The actions bring their own room: under a sticky bar, padding would let the text show through.
          actions ? 'pb-0' : 'pb-[calc(1.5rem+env(safe-area-inset-bottom))]',
          'data-[state=open]:animate-rise-in focus:outline-none',
          'sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:w-[min(480px,calc(100%-48px))] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-lg sm:p-7',
          className,
        )}
      >
        <div className="flex items-start gap-4">
          <div className="flex-1">
            <Primitive.Title className="text-xl leading-snug tracking-[-0.01em]">
              {title}
            </Primitive.Title>
            {description ? (
              <Primitive.Description className="mt-1.5 text-[15px] text-muted">
                {description}
              </Primitive.Description>
            ) : null}
          </div>
          <Primitive.Close
            aria-label={closeLabel}
            className="-mt-1.5 -mr-2 grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-subtle hover:text-ink"
          >
            <X aria-hidden="true" className="size-5" strokeWidth={1.75} />
          </Primitive.Close>
        </div>
        {children && <div className="mt-5">{children}</div>}
        {actions && (
          // On phones the actions stay at the bottom of a long sheet, so they are never below the fold.
          <div className="sticky bottom-0 -mx-5 mt-6 flex flex-col-reverse gap-2.5 border-t border-line bg-surface px-5 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:static sm:mx-0 sm:flex-row sm:justify-end sm:border-0 sm:bg-transparent sm:p-0">
            {actions}
          </div>
        )}
      </Primitive.Content>
    </Primitive.Portal>
  );
}
