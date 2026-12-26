import { useEffect, useRef, useState } from 'react';
import { sentBackReasons, type SentBackReason } from '@findspace/contracts';
import { ChoiceChips } from '@findspace/ui/choice';
import { cn } from '@findspace/ui/cn';
import { Field, FieldSet } from '@findspace/ui/field';
import { primary, secondary } from '@/features/workspace/shared';
import type { DeskProps } from './desk-props';

/** A note's text box: the shared input, as tall as its lines. */
export const noteStyles = 'ui-input block h-auto py-2.5';

/** What the owner has to correct: one reason, and a note in the reviewer's own words. */
export function SendBack({
  data: { d, errorPrefix },
  busy,
  onCancel,
  onSend,
}: {
  data: DeskProps;
  busy: boolean;
  onCancel: () => void;
  onSend: (reason: SentBackReason, note: string) => void;
}) {
  const [reason, setReason] = useState<SentBackReason>('photos');
  const [note, setNote] = useState('');
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => form.current?.querySelector<HTMLElement>('input')?.focus(), []);
  return (
    <form
      ref={form}
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSend(reason, note.trim());
      }}
    >
      <FieldSet legend={d.reason} errorPrefix={errorPrefix}>
        <ChoiceChips
          name="send-back-reason"
          options={sentBackReasons.map((value) => ({ value, label: d.reasons[value] }))}
          value={[reason]}
          onChange={([next]) => next && setReason(next)}
        />
      </FieldSet>
      <Field label={d.note} hint={d.noteHint} errorPrefix={errorPrefix}>
        {(ids) => (
          <textarea
            {...ids}
            rows={2}
            maxLength={500}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            className={noteStyles}
          />
        )}
      </Field>
      <div className="flex flex-wrap justify-end gap-3">
        <button
          type="button"
          className={cn(secondary, 'max-sm:flex-1')}
          disabled={busy}
          onClick={onCancel}
        >
          {d.cancel}
        </button>
        <button type="submit" className={cn(primary, 'max-sm:flex-1')} disabled={busy}>
          {d.sendNote}
        </button>
      </div>
    </form>
  );
}
