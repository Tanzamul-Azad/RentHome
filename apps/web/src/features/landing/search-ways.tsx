'use client';

import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { ListFilter, PenLine } from 'lucide-react';

interface SearchWaysProps {
  /** The kinds of place, on the strip of glass. */
  kinds: ReactNode;
  /** The lists: area, budget and who it is for. */
  fields: ReactNode;
  /** One line for the person's own words. */
  words: ReactNode;
  /** Start with the person's own words: they came along from the other language. */
  startWithWords: boolean;
  text: { write: string; pick: string };
}

/**
 * Enter would press the form's first button, which is the language switch in the header, so the
 * line of words sends itself.
 */
function sendOnEnter(event: KeyboardEvent<HTMLDivElement>) {
  if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
  if (!(event.target instanceof HTMLInputElement)) return;
  event.preventDefault();
  event.target.form?.requestSubmit(event.currentTarget.querySelector('button'));
}

/** Two ways to fill in the hero search: pick from lists, or say it. Only the one in view is sent. */
export function SearchWays({ kinds, fields, words, startWithWords, text }: SearchWaysProps) {
  const [own, setOwn] = useState(startWithWords);
  const line = useRef<HTMLDivElement>(null);
  const swap = () => {
    flushSync(() => setOwn(!own));
    line.current?.querySelector('input')?.focus();
  };
  const Icon = own ? ListFilter : PenLine;
  return (
    <>
      <div className="ways">
        {!own && kinds}
        <button type="button" className="way" onClick={swap}>
          <Icon size={17} strokeWidth={1.75} aria-hidden="true" />
          <span className={own ? undefined : 'way-t'}>{own ? text.pick : text.write}</span>
        </button>
      </div>
      {own ? (
        <div ref={line} className="fields words" onKeyDown={sendOnEnter}>
          {words}
        </div>
      ) : (
        fields
      )}
    </>
  );
}
