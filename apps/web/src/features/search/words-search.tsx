import Form from 'next/form';
import { Search } from 'lucide-react';
import { fill } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import { buttonStyles } from '@renthome/ui/button';
import { cn } from '@renthome/ui/cn';
import type { Dictionary } from '@/i18n/dictionary';
import type { AskedSearch } from './asked-search';

interface WordsSearchProps {
  locale: Locale;
  asked: AskedSearch;
  t: Dictionary['search']['words'];
}

/**
 * A search in the person's own words, Bangla, English or Banglish. It turns into the ordinary
 * filters under it, and says which words had no filter.
 */
export function WordsSearch({ locale, asked, t }: WordsSearchProps) {
  const unused = asked.unused.join(', ');
  return (
    <div className="mb-3 min-[1700px]:mb-0 min-[1700px]:min-w-0 min-[1700px]:flex-1">
      <Form
        // A new search starts from its own words, not from what was typed before it.
        key={asked.words}
        action={`/${locale}/search`}
        role="search"
        className="flex h-14 items-center gap-2 rounded-full border border-line-strong bg-surface pr-1.5 pl-5 shadow-rest focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-navy"
      >
        <Search aria-hidden="true" className="size-5 shrink-0 text-muted" strokeWidth={1.75} />
        <input
          name="q"
          type="search"
          required
          maxLength={200}
          autoComplete="off"
          enterKeyHint="search"
          defaultValue={asked.words}
          aria-label={t.label}
          placeholder={t.example}
          className="h-full min-w-0 flex-1 bg-transparent text-base text-ellipsis outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden"
        />
        <button type="submit" className={cn(buttonStyles({ size: 'md' }), 'rounded-full')}>
          {t.submit}
        </button>
      </Form>
      {unused && (
        <p role="status" className="mt-2 px-5 text-[15px] text-ink/75">
          {fill(asked.understood ? t.unused : t.nothing, { words: unused })}
        </p>
      )}
    </div>
  );
}
