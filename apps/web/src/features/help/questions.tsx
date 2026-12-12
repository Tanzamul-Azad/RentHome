'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Search, Plus, X } from 'lucide-react';
import type { Dictionary } from '@/i18n/dictionary';

type Text = Pick<Dictionary['help'], 'faq' | 'topics' | 'search' | 'clear'> & { empty: string };
export function HelpQuestions({ text }: { text: Text }) {
  const [query, setQuery] = useState('');
  const input = useRef<HTMLInputElement>(null);
  // Read text entered before React attached its input listener on slow connections.
  const attachInput = useCallback((node: HTMLInputElement | null) => {
    input.current = node;
    if (node) setQuery(node.value);
  }, []);
  const term = query.trim().toLowerCase().normalize();
  const matches = text.faq.filter((item) =>
    (item.q + ' ' + item.a).toLowerCase().normalize().includes(term),
  );
  useEffect(() => {
    // A topic link must work even when a previous search hid the section.
    const jump = () => {
      const id = location.hash.slice(1);
      if (!Object.hasOwn(text.topics, id)) return;
      setQuery('');
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
    };
    window.addEventListener('hashchange', jump);
    const nav = document.getElementById('help-topics');
    const clear = () => setQuery('');
    nav?.addEventListener('click', clear);
    return () => {
      window.removeEventListener('hashchange', jump);
      nav?.removeEventListener('click', clear);
    };
  }, [text.topics]);
  return (
    <div className="mx-auto my-12 max-w-6xl lg:my-20">
      <div
        role="search"
        className="mb-10 flex min-h-16 items-center gap-4 border-b border-ink focus-within:border-accent"
      >
        <Search aria-hidden="true" className="shrink-0 text-navy" size={24} />
        <input
          ref={attachInput}
          type="text"
          aria-label={text.search}
          placeholder={text.search}
          className="min-h-14 w-full min-w-0 bg-transparent text-lg outline-none placeholder:text-muted md:text-2xl"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button
            type="button"
            className="grid size-11 shrink-0 place-items-center"
            aria-label={text.clear}
            onClick={() => {
              setQuery('');
              input.current?.focus();
            }}
          >
            <X aria-hidden="true" size={19} />
          </button>
        )}
      </div>
      {!matches.length && (
        <p role="status" className="py-8 text-lg text-muted">
          {text.empty}
        </p>
      )}
      {Object.entries(text.topics).map(([id, label]) => {
        const questions = matches.filter((item) => item.topic === id);
        return (
          <section
            key={id}
            id={id}
            hidden={!questions.length}
            className="mb-12 scroll-mt-24 lg:mb-16"
          >
            <div className="grid gap-3 lg:grid-cols-[2fr_3fr] lg:gap-16">
              <h2 className="py-3 text-2xl tracking-tight md:text-3xl">{label}</h2>
              <div className="divide-y divide-line-strong border-y border-line-strong">
                {questions.map((item) => (
                  <details className="motion-reveal group" key={item.q}>
                    <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 text-lg hover:text-navy group-open:font-medium [&::-webkit-details-marker]:hidden">
                      {item.q}
                      <Plus
                        aria-hidden="true"
                        className="size-5 shrink-0 text-navy motion-safe:transition-transform group-open:rotate-45"
                      />
                    </summary>
                    <p className="max-w-prose pb-6 pr-6 leading-relaxed text-muted">{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
