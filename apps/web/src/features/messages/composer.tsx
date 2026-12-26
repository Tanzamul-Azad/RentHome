'use client';

import { useRef, useState } from 'react';
import { messageMax } from '@findspace/contracts';
import { CalendarPlus, SendHorizontal } from 'lucide-react';
import type { Dictionary } from '@/i18n/dictionary';

/** The writing line under a conversation. Enter sends on a keyboard; on phones it makes a line. */
export function Composer({
  onSend,
  onVisit,
  quick,
  t,
}: {
  onSend: (text: string) => void;
  onVisit: () => void;
  /** Short answers to start from, offered while the line is empty. */
  quick: string[];
  t: Dictionary['messages'];
}) {
  const [text, setText] = useState('');
  const line = useRef<HTMLTextAreaElement>(null);
  const send = () => {
    const ready = text.trim();
    if (!ready) return;
    onSend(ready);
    setText('');
  };
  return (
    <>
      {!text && quick.length > 0 && (
        <ul
          aria-label={t.quick.label}
          className="mb-2.5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] max-md:-mx-3 max-md:px-3 max-lg:[@media(max-height:560px)]:hidden"
        >
          {quick.map((words) => (
            <li key={words} className="shrink-0">
              <button
                type="button"
                onClick={() => {
                  setText(words);
                  line.current?.focus();
                }}
                className="min-h-11 rounded-full bg-tint-sky px-4 text-sm text-navy hover:bg-tint-mist lg:min-h-9"
              >
                {words}
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="flex items-end gap-1 rounded-lg border border-line-strong bg-surface p-1.5 focus-within:border-navy"
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <button
          type="button"
          onClick={onVisit}
          aria-label={t.visit.suggest}
          title={t.visit.suggest}
          className="grid size-12 shrink-0 place-items-center rounded-md text-navy hover:bg-tint-sky"
        >
          <CalendarPlus aria-hidden="true" className="size-5" strokeWidth={1.7} />
        </button>
        <textarea
          ref={line}
          rows={1}
          aria-label={t.write}
          placeholder={t.write}
          maxLength={messageMax}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            const typing = event.nativeEvent.isComposing || event.shiftKey;
            if (event.key !== 'Enter' || typing || matchMedia('(pointer: coarse)').matches) return;
            event.preventDefault();
            send();
          }}
          className="field-sizing-content max-h-40 min-h-12 min-w-0 flex-1 resize-none bg-transparent px-2 py-3 text-base text-ink outline-none placeholder:text-muted"
        />
        <button
          type="submit"
          aria-label={t.send}
          className="grid size-12 shrink-0 place-items-center rounded-md bg-navy text-canvas hover:bg-ink"
        >
          <SendHorizontal aria-hidden="true" className="size-5" strokeWidth={1.7} />
        </button>
      </form>
    </>
  );
}
