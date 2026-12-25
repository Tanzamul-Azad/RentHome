/** Shared chip look for filter links, menus and the phone sheet's inputs. */
export const chipBase = 'ui-chip';

export const chipState = (active: boolean) =>
  active
    ? 'border-navy bg-surface text-navy'
    : 'border-transparent bg-subtle text-ink hover:border-line-strong';
