'use client';

import type { ReactNode } from 'react';
import { DropdownMenu } from 'radix-ui';

const itemStyles =
  'flex h-11 w-full cursor-pointer items-center gap-3 rounded-sm px-3 text-[15px] outline-none data-highlighted:bg-subtle [&_svg]:size-5 [&_svg]:shrink-0';

interface MenuPopoverProps {
  /** The button that opens the menu; it must be a single element that takes a ref. */
  trigger: ReactNode;
  /** A short line at the top (who is signed in), not focusable. */
  label?: ReactNode;
  children: ReactNode;
}

/** A small menu under a button (account, more actions). Arrow keys, typeahead and Escape work. */
export function MenuPopover({ trigger, label, children }: MenuPopoverProps) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className="z-50 min-w-56 animate-fade-in rounded-md border border-line bg-surface p-1.5 shadow-float"
        >
          {label && (
            <DropdownMenu.Label className="truncate px-3 py-2 text-[13px] text-muted">
              {label}
            </DropdownMenu.Label>
          )}
          {children}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

/** A menu row that runs an action. */
export function MenuAction({ onSelect, children }: { onSelect: () => void; children: ReactNode }) {
  return (
    <DropdownMenu.Item onSelect={onSelect} className={itemStyles}>
      {children}
    </DropdownMenu.Item>
  );
}

/** A menu row that is a link; pass the link element (Next's Link) as the child. */
export function MenuLink({ children }: { children: ReactNode }) {
  return (
    <DropdownMenu.Item asChild className={itemStyles}>
      {children}
    </DropdownMenu.Item>
  );
}

export function MenuSeparator() {
  return <DropdownMenu.Separator className="my-1 h-px bg-line" />;
}
