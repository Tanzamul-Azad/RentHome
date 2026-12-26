'use client';

import Link from 'next/link';
import { useRef, useState, type FormEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { parseSearchQuery } from '@findspace/contracts';
import { fill } from '@findspace/i18n/format';
import { Button, buttonStyles } from '@findspace/ui/button';
import { cn } from '@findspace/ui/cn';
import { savePreferences } from '@/features/auth/auth-api';
import { LookingFields } from '@/features/auth/looking-fields';
import { searchHref } from '@/features/search/href';
import { searchSentence } from '@/features/search/search-sentence';
import type { SectionProps } from './about-section';
import { EditActions } from './edit-actions';
import { Section } from './section';
import { useSave } from './use-save';

/** What the person is looking for, as a sentence they can search with. */
export function LookingSection({ details, onSaved, locale, text }: SectionProps) {
  const { account: t, looking: l, common } = text;
  const [editing, setEditing] = useState(false);
  const [answers, setAnswers] = useState(details.preferences);
  const { busy, problem, save, changed } = useSave(t, onSaved);
  const opener = useRef<HTMLButtonElement>(null);
  const { categories, areas, maxBudget, moveIn } = details.preferences;
  const answered = categories.length > 0 || areas.length > 0 || maxBudget || moveIn;
  const query = parseSearchQuery(Object.fromEntries(new URLSearchParams(details.search)));
  const close = () => {
    setEditing(false);
    requestAnimationFrame(() => opener.current?.focus());
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (await save((key) => savePreferences(answers, key))) close();
  };
  return (
    <Section
      ground="sky"
      title={t.looking}
      action={
        !editing && (
          <Button
            ref={opener}
            variant="secondary"
            size="md"
            onClick={() => {
              setAnswers(details.preferences);
              setEditing(true);
            }}
          >
            {t.change}
          </Button>
        )
      }
    >
      {editing ? (
        <form noValidate onSubmit={submit} className="mt-4 flex flex-col gap-7">
          <LookingFields
            value={answers}
            onChange={(next) => {
              changed();
              setAnswers(next);
            }}
            l={l}
            types={text.types}
            locale={locale}
            errorPrefix={common.errorPrefix}
            optional={common.optional}
          />
          <EditActions problem={problem} busy={busy} onCancel={close} t={t} />
        </form>
      ) : answered ? (
        <>
          <p className="mt-2 max-w-[34ch] text-[1.5rem] leading-snug tracking-[-0.02em] text-balance md:text-[1.75rem] [&:lang(bn)]:leading-[1.45]">
            {searchSentence(query, locale, text.sentence)}
          </p>
          {moveIn && (
            <p className="mt-2 text-muted">{fill(t.moving, { when: l.moveIns[moveIn] })}</p>
          )}
          <Link
            href={searchHref(locale, query)}
            className={cn(buttonStyles(), 'mt-5 max-sm:w-full')}
          >
            {t.search}
            <ArrowRight aria-hidden="true" />
          </Link>
        </>
      ) : (
        <p className="mt-1 max-w-[52ch] text-[17px] text-muted">{t.notLooking}</p>
      )}
    </Section>
  );
}
