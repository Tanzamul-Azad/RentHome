'use client';

import { useState } from 'react';
import { sentBackReasons, type DirectoryPlace, type SentBackReason } from '@renthome/contracts';
import { fill } from '@renthome/i18n/format';
import { ChoiceChips } from '@renthome/ui/choice';
import { FieldSet } from '@renthome/ui/field';
import { Ask } from './ask';
import { takeDown } from './desk-api';
import type { DeskProps } from './desk-props';

/** Takes a place out of search without waiting for a complaint. */
export function TakeDown({
  place,
  data,
  onClose,
  onDone,
}: {
  place: DirectoryPlace;
  data: DeskProps;
  onClose: () => void;
  onDone: () => void;
}) {
  const { d, errorPrefix } = data;
  const words = d.placesView;
  const [reason, setReason] = useState<SentBackReason>('facts');
  return (
    <Ask
      title={fill(words.takeDownTitle, { place: place.id })}
      lede={words.takeDownLede}
      label={words.note}
      hint={d.noteHint}
      action={words.takeDownSend}
      data={data}
      onClose={onClose}
      onSend={async (note, key) => {
        await takeDown(place.id, { reason, note }, key);
        onDone();
      }}
    >
      <FieldSet legend={d.reason} errorPrefix={errorPrefix}>
        <ChoiceChips
          name="take-down-reason"
          options={sentBackReasons.map((value) => ({ value, label: d.reasons[value] }))}
          value={[reason]}
          onChange={([next]) => next && setReason(next)}
        />
      </FieldSet>
    </Ask>
  );
}
