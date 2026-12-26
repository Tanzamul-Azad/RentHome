'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { Category } from '@findspace/contracts';
import type { Locale } from '@findspace/i18n/locales';
import { isStarted, saveDraft, useDraft } from './draft';

interface FirstQuestionProps {
  locale: Locale;
  question: string;
  options: { value: Category; label: string }[];
  resume: string;
}

/** The form's own first question. The answer is kept, so the next page opens one step ahead. */
export function FirstQuestion({ locale, question, options, resume }: FirstQuestionProps) {
  const draft = useDraft();
  return (
    <div>
      <p id="first-question" className="text-lg font-medium">
        {question}
      </p>
      <ul aria-labelledby="first-question" className="mt-3 grid grid-cols-4 gap-2 sm:flex">
        {options.map(({ value, label }) => (
          <li key={value}>
            <Link
              href={`/${locale}/list/place`}
              transitionTypes={['nav-forward']}
              onClick={() => saveDraft({ category: value })}
              className="flex h-12 items-center justify-center rounded-full bg-surface font-medium text-ink hover:bg-tint-sky sm:px-6"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
      {isStarted(draft) && (
        <Link
          href={`/${locale}/list/${draft.resume}`}
          transitionTypes={['nav-forward']}
          className="mt-3 inline-flex min-h-11 items-center gap-2 font-medium underline underline-offset-4"
        >
          {resume}
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      )}
    </div>
  );
}
