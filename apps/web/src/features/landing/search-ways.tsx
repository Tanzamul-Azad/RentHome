'use client';

import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { ArrowUp, ListFilter } from 'lucide-react';
import { AssistantMark } from '@/features/assistant/mark';
import { openAssistant } from '@/features/assistant/store';

interface SearchWaysProps {
  /** The kinds of place, on the strip of glass. */
  kinds: ReactNode;
  /** The lists: area, budget and who it is for. */
  fields: ReactNode;
  /** One line to ask the assistant. */
  words: ReactNode;
  /** Start with the person's own words: they came along from the other language. */
  startWithWords: boolean;
  text: { write: string; pick: string; ask: string };
}

/** Two ways into the hero search: pick from lists, or ask the assistant. */
export function SearchWays({ kinds, fields, words, startWithWords, text }: SearchWaysProps) {
  const [own, setOwn] = useState(startWithWords);
  const line = useRef<HTMLDivElement>(null);
  const swap = () => {
    flushSync(() => setOwn(!own));
    line.current?.querySelector('input')?.focus();
  };
  const ask = () => {
    const input = line.current?.querySelector('input');
    // Over the page (phones), closing the panel must not open the keyboard again.
    if (matchMedia('(width < 64rem)').matches) line.current?.querySelector('button')?.focus();
    openAssistant(input?.value);
    if (input) input.value = '';
  };
  // Enter would press the form's first button, which is the language switch in the header.
  const askOnEnter = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
    if (!(event.target instanceof HTMLInputElement)) return;
    event.preventDefault();
    ask();
  };
  return (
    <>
      <div className="ways">
        {!own && kinds}
        <button type="button" className="way" onClick={swap}>
          {own ? (
            <ListFilter size={17} strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <AssistantMark className="way-mark" />
          )}
          <span className={own ? undefined : 'way-t'}>{own ? text.pick : text.write}</span>
        </button>
      </div>
      {own ? (
        <div ref={line} className="fields words" onKeyDown={askOnEnter}>
          {words}
          <button type="button" className="btn go" onClick={ask}>
            <ArrowUp size={18} strokeWidth={2} aria-hidden="true" />
            <span className="go-t">{text.ask}</span>
          </button>
        </div>
      ) : (
        fields
      )}
    </>
  );
}
