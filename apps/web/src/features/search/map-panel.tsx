'use client';

import { lazy, Suspense, useCallback, useRef, useState } from 'react';
import { Map as MapIcon, X } from 'lucide-react';
import { cn } from '@findspace/ui/cn';
import type { MapBlock, MapText } from './map-types';
import styles from './modal.module.css';
import { useMediaQuery } from './use-media-query';

const placeholder = 'h-full rounded-lg border border-line bg-tint-sky';

/** MapLibre is large, so it loads in its own chunk: after the list on wide screens, and only when opened on phones. */
const LazyMap = lazy(() => import('./results-map'));

function ResultsMap(props: React.ComponentProps<typeof LazyMap>) {
  return (
    <Suspense fallback={<div className={placeholder} />}>
      <LazyMap {...props} />
    </Suspense>
  );
}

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
  if (!blocks.length)
    return <p className="hidden rounded-lg bg-tint-sky p-8 text-navy lg:block">{text.empty}</p>;
  return (
    <div className="hidden h-full lg:block">
      {wide ? <ResultsMap blocks={blocks} text={text} /> : <div className={placeholder} />}
    </div>
  );
}

const pill =
  'inline-flex items-center gap-2 rounded-full bg-ink text-sm font-medium whitespace-nowrap text-canvas shadow-float';
const thumbZone = 'left-1/2 -translate-x-1/2';

/** Keep the phone trigger next to alerts, out of the way of the results. */
export function MobileMap(props: MapPanelProps) {
  const wide = useMediaQuery('(min-width: 1024px)');
  return wide || !props.blocks.length ? null : <FullScreenMap {...props} />;
}

function FullScreenMap({ blocks, text }: MapPanelProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [opened, setOpened] = useState(false);

  const open = () => {
    setOpened(true);
    dialog.current?.showModal();
  };
  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-haspopup="dialog"
        className={cn(pill, 'h-11 shrink-0 px-4 lg:hidden')}
      >
        <MapIcon aria-hidden="true" className="size-4" strokeWidth={1.75} />
        {text.open}
      </button>
      <dialog
        ref={dialog}
        aria-label={text.label}
        onClose={() => setOpened(false)}
        className={cn(
          styles.modal,
          'h-dvh max-h-none w-full max-w-none bg-canvas lg:hidden',
          'transition-opacity duration-200 ease-soft starting:open:opacity-0',
        )}
      >
        {opened && <ResultsMap blocks={blocks} text={text} onSelect={close} full />}
        {/* Sits above MapLibre's attribution line, which runs along the bottom edge. */}
        <button
          type="button"
          onClick={close}
          className={cn(
            pill,
            thumbZone,
            'absolute h-12 px-5 bottom-[calc(4.25rem+env(safe-area-inset-bottom))]',
          )}
        >
          <X aria-hidden="true" className="size-4" strokeWidth={1.75} />
          {text.close}
        </button>
      </dialog>
    </>
  );
}

/** The neighbourhood as a circle, never a pin. The map code loads only as it comes near the screen. */
export function ListingArea({ block, text }: { block: MapBlock; text: MapText }) {
  const [near, setNear] = useState(false);
  const watch = useCallback((box: HTMLDivElement | null) => {
    if (!box) return;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setNear(true);
        seen.disconnect();
      },
      { rootMargin: '300px' },
    );
    seen.observe(box);
    return () => seen.disconnect();
  }, []);
  return (
    <div ref={watch} className="h-72 md:h-96">
      {near ? (
        <ResultsMap blocks={[block]} text={text} areaOnly />
      ) : (
        <div className={placeholder} />
      )}
    </div>
  );
}
