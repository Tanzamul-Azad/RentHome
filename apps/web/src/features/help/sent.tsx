'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { Button } from '@findspace/ui/button';

/** What replaces a form once it is sent: the number to quote, and the way to send another. */
export function Sent({
  title,
  again,
  onAgain,
  children,
}: {
  title: string;
  again: string;
  onAgain: () => void;
  children?: ReactNode;
}) {
  const message = useRef<HTMLParagraphElement>(null);
  useEffect(() => message.current?.focus(), []);
  return (
    <div className="rounded-lg bg-surface p-5 md:p-8">
      <p ref={message} tabIndex={-1} role="status" className="text-xl tracking-[-0.01em]">
        {title}
      </p>
      {children}
      <Button className="mt-5" variant="secondary" onClick={onAgain}>
        {again}
      </Button>
    </div>
  );
}
