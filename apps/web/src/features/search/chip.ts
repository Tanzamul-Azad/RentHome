/** Shared chip look for filter links, menus and the phone sheet's inputs. */
export const chipBase =
  'relative inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-sm font-medium whitespace-nowrap after:absolute after:inset-x-0 after:-inset-y-0.5';

export const chipState = (active: boolean) =>
  active
    ? 'border-navy bg-surface text-navy'
    : 'border-transparent bg-subtle text-ink hover:border-line-strong';
