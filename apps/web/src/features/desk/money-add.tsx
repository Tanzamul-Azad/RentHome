'use client';

import { useState } from 'react';
import {
  moneyCategories,
  MoneyInput,
  moneyMethods,
  type MoneyCategory,
  type MoneyEntry,
  type MoneyKind,
  type MoneyMethod,
} from '@findspace/contracts';
import { toLatinDigits } from '@findspace/i18n/format';
import { Button } from '@findspace/ui/button';
import { ChoiceChips } from '@findspace/ui/choice';
import { Dialog, DialogContent } from '@findspace/ui/dialog';
import { Field, FieldSet, TextInput } from '@findspace/ui/field';
import { useIdempotencyKey } from '@/lib/use-idempotency-key';
import { recordMoney } from './desk-api';
import type { ConsoleData } from './desk-props';
import { dhakaDay, FIRST_MONTH } from './months';

/** Writes one amount in the book. It cannot be edited later, only undone. */
export function MoneyAdd({
  data: { d, gallery, errorPrefix },
  onClose,
  onSaved,
}: {
  data: ConsoleData;
  onClose: () => void;
  onSaved: (entry: MoneyEntry) => void;
}) {
  const words = d.moneyView;
  const [today] = useState(() => dhakaDay(Date.now()));
  const [kind, setKind] = useState<MoneyKind>('expense');
  const [category, setCategory] = useState<MoneyCategory>('hosting');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<MoneyMethod>('bkash');
  const [happenedOn, setDay] = useState(today);
  const [note, setNote] = useState('');
  const [wrong, setWrong] = useState<'amount' | 'day' | 'send' | null>(null);
  const [busy, setBusy] = useState(false);
  const key = useIdempotencyKey();

  const save = async () => {
    const whole = Number(toLatinDigits(amount).replace(/[,\s৳]/g, '') || Number.NaN);
    if (!MoneyInput.shape.amount.safeParse(whole).success) return setWrong('amount');
    if (!happenedOn || happenedOn > today || happenedOn < `${FIRST_MONTH}-01`)
      return setWrong('day');
    setBusy(true);
    try {
      onSaved(
        await recordMoney(
          { kind, category, amount: whole, method, note: note.trim(), happenedOn },
          key.get(),
        ),
      );
    } catch {
      setWrong('send');
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        title={words.add}
        closeLabel={gallery.closeLabel}
        actions={
          <>
            <Button variant="secondary" onClick={onClose}>
              {d.cancel}
            </Button>
            <Button disabled={busy} onClick={() => void save()}>
              {words.save}
            </Button>
          </>
        }
      >
        <div className="grid gap-5">
          <FieldSet legend={words.kind} errorPrefix={errorPrefix}>
            <ChoiceChips<MoneyKind>
              name="money-kind"
              options={[
                { value: 'income', label: words.income },
                { value: 'expense', label: words.expense },
              ]}
              value={[kind]}
              onChange={([next]) => {
                if (!next || next === kind) return;
                setKind(next);
                setCategory(moneyCategories[next][0]);
              }}
            />
          </FieldSet>
          <FieldSet legend={words.category} errorPrefix={errorPrefix}>
            <ChoiceChips<MoneyCategory>
              name="money-category"
              options={moneyCategories[kind].map((value) => ({
                value,
                label: words.categories[value],
              }))}
              value={[category]}
              onChange={([next]) => next && setCategory(next)}
            />
          </FieldSet>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label={words.amount}
              error={wrong === 'amount' ? words.amountBad : null}
              errorPrefix={errorPrefix}
            >
              {(ids) => (
                <TextInput
                  {...ids}
                  inputMode="numeric"
                  autoComplete="off"
                  value={amount}
                  onChange={(event) => {
                    setAmount(event.target.value);
                    setWrong(null);
                  }}
                />
              )}
            </Field>
            <Field
              label={words.day}
              error={wrong === 'day' ? words.dayBad : null}
              errorPrefix={errorPrefix}
            >
              {(ids) => (
                <TextInput
                  {...ids}
                  type="date"
                  min={`${FIRST_MONTH}-01`}
                  max={today}
                  value={happenedOn}
                  onChange={(event) => {
                    setDay(event.target.value);
                    setWrong(null);
                  }}
                />
              )}
            </Field>
          </div>
          <FieldSet legend={words.method} errorPrefix={errorPrefix}>
            <ChoiceChips<MoneyMethod>
              name="money-method"
              options={moneyMethods.map((value) => ({ value, label: words.methods[value] }))}
              value={[method]}
              onChange={([next]) => next && setMethod(next)}
            />
          </FieldSet>
          <Field
            label={words.note}
            optional={words.optional}
            hint={words.noteHint}
            error={wrong === 'send' ? d.problems.failed : null}
            errorPrefix={errorPrefix}
          >
            {(ids) => (
              <TextInput
                {...ids}
                maxLength={200}
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />
            )}
          </Field>
        </div>
      </DialogContent>
    </Dialog>
  );
}
