'use client';

import { useEffect } from 'react';
import { Toaster as Sonner, toast } from 'sonner';
import type { Show } from './toast';

interface ToasterViewProps {
  regionLabel: string;
  /** Called once Sonner listens, to show the toasts sent before it loaded. Returns a cleanup. */
  ready: (show: Show) => () => void;
}

/**
 * Where toasts appear: bottom centre, above the phone tab bar and the iPhone home indicator.
 * Toasts report something that happened off-screen ("Saved", "Code sent"); errors that need
 * action stay inline in the page instead.
 */
export default function ToasterView({ regionLabel, ready }: ToasterViewProps) {
  // Sonner's own effect (a child) subscribes first; then queued toasts can be shown.
  useEffect(
    () =>
      ready((kind, message, action) => {
        const options = action ? { action: { label: action.label, onClick: action.onClick } } : {};
        return kind === 'success' ? toast.success(message, options) : toast(message, options);
      }),
    [ready],
  );
  return (
    <Sonner
      position="bottom-center"
      offset={24}
      mobileOffset={{ bottom: 'calc(80px + env(safe-area-inset-bottom))' }}
      duration={5000}
      closeButton={false}
      containerAriaLabel={regionLabel}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            'flex w-full items-center gap-3 rounded-md bg-ink px-4 py-3.5 text-[15px] text-canvas shadow-float sm:w-[360px]',
          title: 'flex-1',
          description: 'text-on-midnight-muted text-sm',
          actionButton:
            'ml-auto h-9 shrink-0 rounded-xs px-3 text-sm font-medium text-lamp hover:bg-midnight-2',
          icon: 'text-fresh-dot [&_svg]:size-5',
        },
      }}
    />
  );
}
