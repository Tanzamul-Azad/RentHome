import Link from 'next/link';
import type { ReactNode } from 'react';
import { Check, X } from 'lucide-react';
import {
  areaIds,
  areas,
  budgetSteps,
  categories,
  searchQueryToParams,
  sorts,
  features,
  type SearchQuery,
} from '@renthome/contracts';
import { fill, formatDay, formatTaka } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import { cn } from '@renthome/ui/cn';
import type { Dictionary } from '@/i18n/dictionary';
import { chipBase, chipState } from './chip';
import { sheetFacets } from './facets';
import { FilterSheet } from './filter-sheet';
import { Menu } from './menu';
import { searchHref } from './href';

interface FilterBarProps {
  locale: Locale;
  query: SearchQuery;
  now: Date;
  t: Dictionary;
}

/**
 * One clear hierarchy: the kind of place, then a search bar for area, budget and who can stay
 * (links, so they work before hydration and every search can be shared), then everything else in
 * the Filters sheet, listed as chips to remove. Sort sits apart on the right. Below 768 px the bar
 * folds into the sheet and sort becomes a compact menu.
 */
export async function FilterBar({ locale, query, t, now }: FilterBarProps) {
  const href = (patch: Partial<SearchQuery>) => searchHref(locale, query, patch);
  const s = t.search;
  const upTo = (max: number) => fill(s.budget.upTo, { amount: formatTaka(max, locale) });
  const audiences = [
    { value: '', label: s.allPeople },
    { value: 'female', label: s.womenOnly },
    { value: 'male', label: s.menOnly },
  ];
  const audience = query.women ? 'female' : query.men ? 'male' : '';
  const budgetLabel = query.max ? upTo(query.max) : s.budget.any;
  const sortMenu = (compact: boolean) => (
    <Menu
      label={s.sort[query.sort]}
      active={false}
      prefix={s.sort.label}
      align="end"
      compact={compact}
      variant={compact ? 'chip' : 'quiet'}
    >
      {sorts.map((sort) => (
        <MenuLink key={sort} href={href({ sort })} active={query.sort === sort}>
          {s.sort[sort]}
        </MenuLink>
      ))}
    </Menu>
  );
  // The bar shows area, budget and audience; the rest are set in the sheet and listed here to remove.
  const applied = [
    ...(query.by
      ? [
          {
            key: 'by',
            label: fill(s.byDate, { date: formatDay(query.by, locale) }),
            href: href({ by: undefined }),
          },
        ]
      : []),
    ...query.has.map((feature) => ({
      key: feature,
      label: t.listing.features[feature],
      href: href({ has: query.has.filter((f) => f !== feature) }),
    })),
  ];
  const anyFilter = Boolean(query.area || query.max || audience || applied.length);
  // Phones have no search bar, so area, budget and audience join the removable chips there.
  const phoneApplied = [
    ...(query.area
      ? [{ key: 'area', label: areas[query.area][locale], href: href({ area: undefined }) }]
      : []),
    ...(query.max ? [{ key: 'max', label: upTo(query.max), href: href({ max: undefined }) }] : []),
    ...(audience
      ? [
          {
            key: 'audience',
            label: query.women ? s.womenOnly : s.menOnly,
            href: href({ women: undefined, men: undefined }),
          },
        ]
      : []),
    ...applied,
  ];
  const clearAll = (
    <Link
      href={href({
        area: undefined,
        max: undefined,
        women: undefined,
        men: undefined,
        by: undefined,
        has: [],
      })}
      className="inline-flex min-h-11 items-center px-2 text-sm font-medium whitespace-nowrap text-navy underline underline-offset-4"
    >
      {s.sheet.clear}
    </Link>
  );
  const divider = <span aria-hidden="true" className="h-8 w-px shrink-0 bg-line" />;

  return (
    <nav aria-label={s.filtersLabel} className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-full bg-subtle p-1 max-md:w-full max-md:overflow-x-auto max-md:[scrollbar-width:none]">
          {[undefined, ...categories].map((type) => {
            const active = query.type === type;
            return (
              <Link
                key={type ?? 'all'}
                href={href({ type })}
                aria-current={active ? 'true' : undefined}
                className={cn(
                  'relative inline-flex h-9 items-center rounded-full px-4 text-sm font-medium whitespace-nowrap text-muted after:absolute after:inset-x-0 after:-inset-y-1 max-md:flex-1 max-md:shrink-0 max-md:justify-center max-md:px-3',
                  active ? 'bg-surface text-ink shadow-sm shadow-ink/12' : 'hover:text-ink',
                )}
              >
                {type ? s.type[type] : s.type.all}
              </Link>
            );
          })}
        </div>
        <div className="ml-auto max-md:hidden">{sortMenu(false)}</div>
      </div>

      <div className="flex flex-wrap items-center gap-2 md:gap-3">
        <div className="flex items-center gap-1 rounded-full border border-line-strong bg-surface p-1 shadow-rest max-md:hidden">
          <Menu
            variant="field"
            label={query.area ? areas[query.area][locale] : s.area.all}
            active={Boolean(query.area)}
            prefix={s.area.label}
          >
            {[undefined, ...areaIds].map((area) => (
              <MenuLink key={area ?? 'all'} href={href({ area })} active={query.area === area}>
                {area ? areas[area][locale] : s.area.all}
              </MenuLink>
            ))}
          </Menu>
          {divider}
          <Menu
            variant="field"
            label={budgetLabel}
            active={Boolean(query.max)}
            prefix={s.budget.label}
          >
            {[undefined, ...budgetSteps].map((max) => (
              <MenuLink key={max ?? 'any'} href={href({ max })} active={query.max === max}>
                {max ? upTo(max) : s.budget.any}
              </MenuLink>
            ))}
          </Menu>
          {divider}
          <Menu
            variant="field"
            label={query.women ? s.womenOnly : query.men ? s.menOnly : s.allPeople}
            active={!!audience}
            prefix={s.audience}
          >
            {audiences.map((option) => (
              <MenuLink
                key={option.value}
                active={audience === option.value}
                href={href({
                  women: option.value === 'female' ? '1' : undefined,
                  men: option.value === 'male' ? '1' : undefined,
                })}
              >
                {option.label}
              </MenuLink>
            ))}
          </Menu>
        </div>
        <FilterSheet
          className="md:h-14 md:px-5"
          locale={locale}
          base={`/${locale}/search`}
          keep={searchQueryToParams({
            type: query.type,
            has: [],
            sort: query.sort,
            unknown: query.unknown,
          }).toString()}
          initial={{
            area: query.area ?? '',
            max: query.max ? String(query.max) : '',
            audience,
            by: query.by ?? '',
            has: query.has,
          }}
          facets={await sheetFacets(query, now)}
          audiences={audiences}
          areas={[
            { value: '', label: s.area.all },
            ...areaIds.map((area) => ({ value: area, label: areas[area][locale] })),
          ]}
          budgets={[
            { value: '', label: s.budget.any },
            ...budgetSteps.map((max) => ({ value: String(max), label: upTo(max) })),
          ]}
          features={features.map((feature) => ({
            value: feature,
            label: t.listing.features[feature],
          }))}
          text={{
            open: s.filtersLabel,
            active: s.filtersActive,
            close: s.sheet.close,
            area: s.area.label,
            budget: s.budget.label,
            features: s.sheet.features,
            audience: s.audience,
            by: s.availableBy,
            clear: s.sheet.clear,
            showOne: s.sheet.showOne,
            showMany: s.sheet.showMany,
          }}
        />
        {anyFilter && (
          <ul aria-label={s.applied} className="flex flex-wrap items-center gap-2 max-md:hidden">
            {applied.map((filter) => (
              <li key={filter.key}>
                <RemoveChip href={filter.href} label={filter.label} remove={s.removeFilter} />
              </li>
            ))}
            <li>{clearAll}</li>
          </ul>
        )}
        <div className="ml-auto md:hidden">{sortMenu(true)}</div>
      </div>
      {anyFilter && (
        <ul
          aria-label={s.applied}
          className="-mx-4 flex gap-2 overflow-x-auto px-4 py-0.5 [scrollbar-width:none] md:hidden"
        >
          {phoneApplied.map((filter) => (
            <li key={filter.key} className="shrink-0">
              <RemoveChip href={filter.href} label={filter.label} remove={s.removeFilter} />
            </li>
          ))}
          <li className="shrink-0">{clearAll}</li>
        </ul>
      )}
    </nav>
  );
}

function RemoveChip({ href, label, remove }: { href: string; label: string; remove: string }) {
  return (
    <Link
      href={href}
      aria-label={fill(remove, { filter: label })}
      className={cn(chipBase, chipState(true), 'pr-3')}
    >
      {label}
      <X aria-hidden="true" className="size-4" strokeWidth={2} />
    </Link>
  );
}

function MenuLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <li>
      <Link
        href={href}
        aria-current={active ? 'true' : undefined}
        className={cn(
          'flex h-11 items-center justify-between gap-6 rounded-sm px-3 text-sm whitespace-nowrap hover:bg-subtle',
          active && 'font-medium text-navy',
        )}
      >
        {children}
        {active && <Check aria-hidden="true" className="size-4" strokeWidth={2} />}
      </Link>
    </li>
  );
}
