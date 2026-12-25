'use client';

import { useState } from 'react';
import { messageMax } from '@renthome/contracts';
import { SendHorizontal } from 'lucide-react';
import { cn } from '@renthome/ui/cn';
import type { Dictionary } from '@/i18n/dictionary';

/** The writing line under a conversation. Enter sends on a keyboard; on phones it makes a line. */
export function Composer({
  onSend,
  t,
}: {
  onSend: (text: string) => void;
  t: Pick<Dictionary['messages'], 'write' | 'send'>;
}) {
  const [text, setText] = useState('');
  const send = () => {
    const ready = text.trim();
    if (!ready) return;
    onSend(ready);
    setText('');
  };
  return (
    <form
      className="flex items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      <textarea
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
        className={cn('ui-input', 'field-sizing-content h-auto max-h-40 min-h-12 resize-none py-3')}
      />
      <button
        type="submit"
        aria-label={t.send}
        className="grid size-12 shrink-0 place-items-center rounded-sm bg-navy text-canvas hover:bg-ink"
      >
        <SendHorizontal aria-hidden="true" className="size-5" strokeWidth={1.7} />
      </button>
    </form>
  );
}
