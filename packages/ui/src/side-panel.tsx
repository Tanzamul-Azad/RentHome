'use client';

import type { CSSProperties, ReactNode, RefObject } from 'react';
import { Dialog as Primitive } from 'radix-ui';
import { cn } from './cn';

export const SidePanelTitle = Primitive.Title;
export const SidePanelClose = Primitive.Close;

interface SidePanelProps {
  /**
   * True where it covers the page (phones, tablets): focus stays inside, and the page behind is
   * dimmed and does not scroll.
   */
  modal: boolean;
  onClose: () => void;
  /** Focused when the panel opens; without it the panel itself is. */
  first?: RefObject<HTMLElement | null> | undefined;
  returnFocusTo?: HTMLElement | null | undefined;
  className?: string;
  style?: CSSProperties | undefined;
  children: ReactNode;
}

/**
 * A panel beside the page. Where there is room the page stays usable next to it; Escape and its
 * close button dismiss it, a click on the page does not; a tap on the dimmed page does.
 */
export function SidePanel({
  modal,
  onClose,
  first,
  returnFocusTo,
  className,
  style,
  children,
}: SidePanelProps) {
  return (
    <Primitive.Root open modal={modal} onOpenChange={(open) => !open && onClose()}>
      <Primitive.Portal>
        <Primitive.Overlay className="fixed inset-0 z-50 bg-ink/45 data-[state=open]:animate-fade-in" />
        <Primitive.Content
          aria-describedby={undefined}
          onInteractOutside={(event) => {
            if (!modal) event.preventDefault();
          }}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            (first?.current ?? (event.currentTarget as HTMLElement)).focus();
          }}
          onCloseAutoFocus={(event) => {
            if (!returnFocusTo?.isConnected) return;
            event.preventDefault();
            returnFocusTo.focus();
          }}
          className={cn('focus:outline-none', className)}
          style={style}
        >
          {children}
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}
