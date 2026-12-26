'use client';

import { useState, type ReactNode } from 'react';
import { Button } from '@findspace/ui/button';
import { Dialog, DialogContent } from '@findspace/ui/dialog';
import { Field } from '@findspace/ui/field';
import { useIdempotencyKey } from '@/lib/use-idempotency-key';
import type { DeskProps } from './desk-props';
import { noteStyles } from './send-back';

/** A step that others will feel: what it does, why in our own words, and one button to do it. */
export function Ask({
  title,
  lede,
  label,
  hint,
  max = 500,
  action,
  data: { d, gallery, errorPrefix },
  children,
  onClose,
  onSend,
}: {
  title: string;
  lede: string;
  /** What the words are for, and who reads them. */
  label: string;
  hint: string;
  max?: number;
  action: string;
  data: DeskProps;
  /** More to choose, above the words. */
  children?: ReactNode;
  onClose: () => void;
  onSend: (note: string, idempotencyKey: string) => Promise<void>;
}) {
  const [note, setNote] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const key = useIdempotencyKey();
  const send = async () => {
    if (note.trim().length < 3) return setProblem(d.whyMissing);
    setBusy(true);
    try {
      await onSend(note.trim(), key.get());
    } catch {
      setProblem(d.problems.failed);
      setBusy(false);
    }
  };
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        title={title}
        description={lede}
        closeLabel={gallery.closeLabel}
        actions={
          <>
            <Button variant="secondary" onClick={onClose}>
              {d.cancel}
            </Button>
            <Button disabled={busy} onClick={() => void send()}>
              {action}
            </Button>
          </>
        }
      >
        <div className="grid gap-5">
          {children}
          <Field label={label} hint={hint} error={problem} errorPrefix={errorPrefix}>
            {(ids) => (
              <textarea
                {...ids}
                rows={3}
                maxLength={max}
                value={note}
                onChange={(event) => {
                  setNote(event.target.value);
                  setProblem(null);
                }}
                className={noteStyles}
              />
            )}
          </Field>
        </div>
      </DialogContent>
    </Dialog>
  );
}
