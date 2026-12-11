'use client';

import dynamic from 'next/dynamic';
import { useRef, useState } from 'react';
import { Map as MapIcon, X } from 'lucide-react';
import { cn } from '@renthome/ui/cn';
import type { MapBlock, MapText } from './map-types';
import styles from './modal.module.css';
import { useMediaQuery } from './use-media-query';

const placeholder = 'h-full rounded-lg border border-line bg-tint-sky';

/** MapLibre is large, so it loads in its own chunk: after the list on wide screens, and only when opened on phones. */
const ResultsMap = dynamic(() => import('./results-map'), {
  ssr: false,
  loading: () => <div className={placeholder} />,
});

interface MapPanelText extends MapText {
  open: string;
  close: string;
}

interface MapPanelProps {
  blocks: MapBlock[];
  text: MapPanelText;
}

export function MapPanel({ blocks, text }: MapPanelProps) {
  const wide = useMediaQuery('(min-width: 1024px)');
  return (
    <>
      <div className="hidden h-full lg:block">
        {wide ? <ResultsMap blocks={blocks} text={text} /> : <div className={placeholder} />}
      </div>
      {!wide && blocks.length > 0 && <FullScreenMap blocks={blocks} text={text} />}
    </>
  );
}

const pill =
  'inline-flex h-12 items-center gap-2 rounded-full bg-ink px-5 text-sm font-medium whitespace-nowrap text-canvas shadow-float';
const thumbZone = 'left-1/2 -translate-x-1/2';

/**
 * Below 1024 px: a floating pill in the thumb zone, above the tab bar, opens the map full screen;
 * the close button takes the same spot, clear of MapLibre's attribution line.
 */
function FullScreenMap({ blocks, text }: MapPanelProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [opened, setOpened] = useState(false);

  const open = () => {
    setOpened(true);
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();

  return (
    <>
      <button
        ref={trigger}
        type="button"
        onClick={open}
        aria-haspopup="dialog"
        className={cn(
          pill,
          thumbZone,
          'fixed bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-30 lg:hidden',
        )}
      >
        <MapIcon aria-hidden="true" className="size-4" strokeWidth={1.75} />
        {text.open}
      </button>
      <dialog
        ref={dialog}
        aria-label={text.label}
        onClose={() => trigger.current?.focus({ preventScroll: true })}
        className={cn(
          styles.modal,
          'h-dvh max-h-none w-full max-w-none bg-canvas lg:hidden',
          'transition-opacity duration-200 ease-soft starting:open:opacity-0',
        )}
      >
        {opened && (
          <ResultsMap
            blocks={blocks}
            text={text}
            onSelect={close}
            className="rounded-none border-0"
          />
        )}
        {/* Sits above MapLibre's attribution line, which runs along the bottom edge. */}
        <button
          type="button"
          onClick={close}
          className={cn(
            pill,
            thumbZone,
            'absolute bottom-[calc(4.25rem+env(safe-area-inset-bottom))]',
          )}
        >
          <X aria-hidden="true" className="size-4" strokeWidth={1.75} />
          {text.close}
        </button>
      </dialog>
    </>
  );
}
