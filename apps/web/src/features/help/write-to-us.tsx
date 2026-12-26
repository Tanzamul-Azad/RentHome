'use client';

import { useState, type FormEvent } from 'react';
import type { QuestionTopic } from '@renthome/contracts';
import { fill, toLatinDigits } from '@renthome/i18n/format';
import { Button } from '@renthome/ui/button';
import { ChoiceChips } from '@renthome/ui/choice';
import { Field, FieldSet, TextInput } from '@renthome/ui/field';
import { useSession } from '@/features/auth/session';
import type { Dictionary } from '@/i18n/dictionary';
import { api, ApiError } from '@/lib/api';
import { useIdempotencyKey } from '@/lib/use-idempotency-key';
import { receipt } from './receipt';
import { Sent } from './sent';

// Listed here so the public page does not load Zod; the type keeps it in step with contracts.
const topics: QuestionTopic[] = ['account', 'privacy', 'listing', 'other'];
const contact = /^(?:[^@\s]+@[^@\s]+\.[^@\s]+|(?:\+?88)?01[3-9][\d\s-]{8,11})$/;

/** Anything that is not about one place: a person on the team reads it and answers. */
export function WriteToUs({
  t,
  sponsorship = false,
}: {
  t: Dictionary['help']['write'];
  sponsorship?: boolean;
}) {
  const user = useSession();
  const [selectedTopic, setTopic] = useState<QuestionTopic>();
  const topic = sponsorship ? 'other' : selectedTopic;
  const [text, setText] = useState('');
  const [typed, setTyped] = useState<string>();
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [reference, setReference] = useState<string>();
  const key = useIdempotencyKey();
  const replyTo = toLatinDigits(typed ?? user?.email ?? '').trim();
  const prefix = sponsorship ? '[Sponsorship]\n' : '';
  const errors = {
    topic: topic ? null : t.topicEmpty,
    text: text.trim().length >= 5 ? null : t.textEmpty,
    replyTo: contact.test(replyTo) ? null : t.replyInvalid,
  };

  const change = (apply: () => void) => {
    key.reset();
    setFailed(null);
    apply();
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTried(true);
    const first = errors.topic ? 'topic' : errors.text ? 'text' : errors.replyTo ? 'replyTo' : null;
    if (first) {
      event.currentTarget.querySelector<HTMLElement>(`[name=${first}]`)?.focus();
      return;
    }
    setBusy(true);
    setFailed(null);
    try {
      const sent = await api('/v1/questions', {
        method: 'POST',
        body: { topic, text: prefix + text.trim(), replyTo },
        schema: receipt,
        idempotencyKey: key.get(),
      });
      setReference(sent.reference);
    } catch (error) {
      setFailed(error instanceof ApiError && error.code === 'OFFLINE' ? t.offline : t.failed);
    } finally {
      setBusy(false);
    }
  };

  if (reference)
    return (
      <Sent
        title={fill(t.done, { id: reference })}
        again={t.again}
        onAgain={() => {
          key.reset();
          setReference(undefined);
          setText('');
          setTried(false);
        }}
      >
        <p className="mt-2 text-muted">{fill(t.doneNext, { to: replyTo })}</p>
      </Sent>
    );
  return (
    <form
      noValidate
      onSubmit={submit}
      className="flex flex-col gap-6 rounded-lg bg-surface p-5 md:p-8"
    >
      {!sponsorship && (
        <FieldSet legend={t.topic} error={tried ? errors.topic : null} errorPrefix={t.errorPrefix}>
          <ChoiceChips
            name="topic"
            value={selectedTopic ? [selectedTopic] : []}
            onChange={([value]) => change(() => setTopic(value))}
            options={topics.map((value) => ({ value, label: t.topics[value] }))}
          />
        </FieldSet>
      )}
      <Field
        label={t.text}
        hint={t.textHint}
        error={tried ? errors.text : null}
        errorPrefix={t.errorPrefix}
      >
        {(ids) => (
          <textarea
            {...ids}
            name="text"
            rows={5}
            maxLength={1000 - prefix.length}
            value={text}
            onChange={(event) => change(() => setText(event.target.value))}
            className="ui-input h-auto py-3"
          />
        )}
      </Field>
      <Field
        label={t.replyTo}
        hint={t.replyHint}
        error={tried ? errors.replyTo : null}
        errorPrefix={t.errorPrefix}
      >
        {(ids) => (
          <TextInput
            {...ids}
            name="replyTo"
            autoComplete="email"
            maxLength={254}
            value={typed ?? user?.email ?? ''}
            onChange={(event) => change(() => setTyped(event.target.value))}
          />
        )}
      </Field>
      {failed && (
        <p role="alert" className="text-accent">
          {failed}
        </p>
      )}
      <Button type="submit" className="sm:self-start" loading={busy} loadingText={t.sending}>
        {t.send}
      </Button>
    </form>
  );
}
