'use client';

import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { PanelRightClose, PanelRightOpen } from 'lucide-react';
import { cn } from '@findspace/ui/cn';
import { rememberPanel, type PanelName } from '@/lib/panels';
import { smoothly } from '@/lib/smoothly';

interface SplitViewProps {
  name: PanelName;
  /** The remembered choice: the main side's share in percent, or "closed". */
  remembered: string | undefined;
  /** The main side's share in percent when nothing is remembered, and its limits. */
  share: number;
  min: number;
  max: number;
  main: ReactNode;
  side: ReactNode;
  text: { resize: string; hide: string; show: string };
  className?: string;
}

/**
 * Two panes with a divider that can be dragged, from 1024 px; below that the panes stack. Dragging
 * the divider to the edge, or the button on it, folds the side pane into a slim rail, which brings
 * it back. Arrow keys move the divider, Enter folds the pane and a double-click restores the split.
 */
export function SplitView({
  name,
  remembered,
  share,
  min,
  max,
  main,
  side,
  text,
  className,
}: SplitViewProps) {
  const id = useId();
  const frame = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(remembered !== 'closed');
  const [size, setSize] = useState(() => {
    const saved = Number(remembered);
    return saved >= min && saved <= max ? saved : share;
  });
  const drag = useRef(size);

  const keep = (next: number) => {
    const value = Math.round(Math.min(max, Math.max(min, next)));
    drag.current = value;
    setSize(value);
    rememberPanel(name, String(value));
  };
  const fold = (closed: boolean) => {
    smoothly(() => setOpen(!closed));
    rememberPanel(name, closed ? 'closed' : String(size));
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const box = frame.current?.getBoundingClientRect();
    if (!box || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    drag.current = ((event.clientX - box.left) / box.width) * 100;
    // Straight to the element: the lists and the map inside need no new render while it moves.
    const shown = Math.min(max, Math.max(min, drag.current));
    frame.current?.style.setProperty('--main', `${shown}%`);
    event.currentTarget.toggleAttribute('data-letting-go', drag.current > max + 8);
  };
  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    event.currentTarget.releasePointerCapture(event.pointerId);
    event.currentTarget.removeAttribute('data-letting-go');
    if (drag.current > max + 8) {
      frame.current?.style.setProperty('--main', `${size}%`);
      fold(true);
    } else keep(drag.current);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const next = {
      ArrowLeft: size - 3,
      ArrowRight: size + 3,
      Home: min,
      End: max,
    }[event.key];
    if (next !== undefined) keep(next);
    else if (event.key === 'Enter') fold(true);
    else return;
    event.preventDefault();
  };

  return (
    <div
      ref={frame}
      style={{ '--main': `${size}%` } as React.CSSProperties}
      className={cn(
        'lg:grid',
        open
          ? 'lg:grid-cols-[minmax(0,var(--main))_1.75rem_minmax(0,1fr)]'
          : 'lg:grid-cols-[minmax(0,1fr)_4.5rem] lg:gap-4',
        className,
      )}
    >
      <div className="@container min-w-0">{main}</div>
      {open && (
        <div className="relative hidden lg:block">
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label={text.resize}
            aria-controls={id}
            aria-valuemin={min}
            aria-valuemax={max}
            aria-valuenow={size}
            tabIndex={0}
            title={text.resize}
            // Without this the browser starts dragging whatever text is selected.
            onMouseDown={(event) => event.preventDefault()}
            onPointerDown={(event) => {
              drag.current = size;
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onDoubleClick={() => keep(share)}
            onKeyDown={onKeyDown}
            className="group/divider absolute inset-0 cursor-col-resize touch-none select-none focus-visible:outline-none"
          >
            <span className="sticky top-[50dvh] mx-auto grid h-14 w-1.5 -translate-y-1/2 place-items-center rounded-full bg-line-strong transition-[background-color,scale] duration-200 ease-soft group-hover/divider:scale-x-150 group-hover/divider:bg-navy group-focus-visible/divider:bg-navy group-focus-visible/divider:outline-2 group-focus-visible/divider:outline-offset-4 group-focus-visible/divider:outline-navy group-active/divider:bg-navy group-data-letting-go/divider:bg-accent" />
          </div>
          <button
            type="button"
            aria-expanded
            aria-controls={id}
            aria-label={text.hide}
            title={text.hide}
            onClick={() => fold(true)}
            className="sticky top-[5.5rem] z-10 mx-auto grid size-7 place-items-center rounded-full border border-line-strong bg-surface text-navy hover:border-navy"
          >
            <PanelRightClose aria-hidden="true" className="size-4" strokeWidth={1.6} />
          </button>
        </div>
      )}
      <div id={id} className={cn('min-w-0', !open && 'lg:hidden')}>
        {side}
      </div>
      {!open && (
        <div className="max-lg:hidden">
          <button
            type="button"
            aria-expanded={false}
            aria-controls={id}
            onClick={() => fold(false)}
            className="sticky top-[5.5rem] flex w-full flex-col items-center gap-1.5 rounded-md border border-line bg-surface px-1 py-3.5 text-center text-xs font-medium text-navy shadow-rest hover:border-navy"
          >
            <PanelRightOpen aria-hidden="true" className="size-5" strokeWidth={1.6} />
            {text.show}
          </button>
        </div>
      )}
    </div>
  );
}
