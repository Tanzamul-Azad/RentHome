'use client';

import { useRef, useState } from 'react';
import type { StaffQuestion } from '@findspace/contracts';
import { fill, formatAgo } from '@findspace/i18n/format';
import { cn } from '@findspace/ui/cn';
import { Field } from '@findspace/ui/field';
import { primary } from '@/features/workspace/shared';
import { useIdempotencyKey } from '@/lib/use-idempotency-key';
import { answerQuestion } from './desk-api';
import type { ConsoleData, Problem } from './desk-props';
import { address } from './route';
import { noteStyles } from './send-back';

/** One question: what they asked, where they want the answer, and our answer. */
export function QuestionCase({
  question,
  data,
  onAnswered,
  onProblem,
}: {
  question: StaffQuestion;
  data: ConsoleData;
  onAnswered: (emailed: boolean) => void;
  onProblem: (error: unknown) => Problem;
}) {
  const { d, locale } = data;
  const words = d.questionsView;
  const [answer, setAnswer] = useState('');
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const key = useIdempotencyKey();
  const byEmail = question.replyTo.includes('@');

  async function send() {
    if (answer.trim().length < 3) {
      setMissing(true);
      box.current?.focus();
      return;
    }
    setBusy(true);
    try {
      onAnswered((await answerQuestion(question.reference, answer.trim(), key.get())).emailed);
    } catch (error) {
      if (onProblem(error) !== 'failed') key.reset();
      setBusy(false);
    }
  }

  return (
    <article className="rounded-lg border border-line-strong bg-surface p-5 md:p-7">
      <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <div className="min-w-0">
          <h2 className="text-2xl tracking-tight text-ink md:text-[1.75rem]">
            {data.topics[question.topic] ?? question.topic}
          </h2>
          <p className="mt-0.5 text-sm text-muted">
            {question.reference} ·{' '}
            {formatAgo(new Date(question.createdAt), new Date(data.now), locale)}
          </p>
        </div>
        {question.account && data.sections.includes('people') && (
          <a
            href={address('people', question.account)}
            className="inline-flex min-h-11 items-center text-sm font-medium text-navy underline-offset-4 hover:underline"
          >
            {words.person}
          </a>
        )}
      </header>
      <section aria-labelledby="asked" className="mt-6">
        <h3 id="asked" className="text-sm text-muted">
          {words.asked}
        </h3>
        <blockquote
          lang={question.language}
          className="mt-1.5 max-w-[60ch] text-lg text-pretty wrap-anywhere whitespace-pre-wrap text-ink"
        >
          {question.text}
        </blockquote>
      </section>
      <div className="mt-7 border-t border-line pt-5">
        {question.answeredAt ? (
          <>
            <h3 className="text-sm text-muted">{words.given}</h3>
            <p className="mt-1.5 max-w-[60ch] wrap-anywhere whitespace-pre-wrap text-ink">
              {question.answer}
            </p>
          </>
        ) : (
          <>
            <Field
              label={words.answer}
              hint={fill(byEmail ? words.answerHint : words.answerPhone, { to: question.replyTo })}
              error={missing ? words.missing : null}
              errorPrefix={data.errorPrefix}
            >
              {(ids) => (
                <textarea
                  {...ids}
                  ref={box}
                  rows={5}
                  maxLength={2000}
                  value={answer}
                  onChange={(event) => {
                    setAnswer(event.target.value);
                    setMissing(false);
                  }}
                  className={noteStyles}
                />
              )}
            </Field>
            <button
              type="button"
              className={cn(primary, 'mt-4 max-sm:w-full')}
              disabled={busy}
              onClick={() => void send()}
            >
              {byEmail ? words.send : words.keep}
            </button>
          </>
        )}
      </div>
    </article>
  );
}
