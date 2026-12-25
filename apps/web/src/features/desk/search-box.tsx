import { Search, X } from 'lucide-react';

export function SearchBox({
  label,
  clear,
  value,
  onChange,
}: {
  label: string;
  /** The clear button's name. */
  clear: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-3.5 left-3 size-5 text-muted"
        strokeWidth={1.6}
      />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="ui-input px-10 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          aria-label={clear}
          onClick={() => onChange('')}
          className="absolute top-0.5 right-0.5 grid size-11 place-items-center text-muted hover:text-ink"
        >
          <X aria-hidden="true" className="size-4.5" />
        </button>
      )}
    </div>
  );
}
