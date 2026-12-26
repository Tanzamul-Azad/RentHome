import Link from 'next/link';
import type { ReactNode } from 'react';
import { Check, X } from 'lucide-react';
import {
  areas,
  audienceOf,
  audienceQuery,
  audiences,
  budgetSteps,
  categories,
  commutePlaces,
  searchQueryToParams,
  sorts,
  features,
  freeBy,
  type SearchQuery,
} from '@findspace/contracts';
import { fill, formatDay, formatNumber, formatTaka } from '@findspace/i18n/format';
import type { Locale } from '@findspace/i18n/locales';
import { cn } from '@findspace/ui/cn';
import { HomeIcon } from '@/components/home-icons';
import type { Dictionary } from '@/i18n/dictionary';
import { areaOptions } from '@/lib/area-options';
import { chipBase, chipState } from './chip';
import { FilterSheet } from './filter-sheet';
import { Menu } from './menu';
import { searchHref } from './href';
import { nearLabel } from './search-sentence';

interface FilterBarProps {
  locale: Locale;
  query: SearchQuery;
  /** How many places the search finds. */
  total: number;
  t: Dictionary;
}

/**
 * One bar: the kind of place, then area, budget and who can stay (links, so they work before
 * hydration and every search can be shared), then everything else in the Filters sheet, listed under
 * the bar as chips to remove. Sort sits apart on the right. Below 768 px the bar folds into the
 * sheet and sort becomes a compact menu.
 */
export function FilterBar({ locale, query, total, t }: FilterBarProps) {
  const href = (patch: Partial<SearchQuery>) => searchHref(locale, query, patch);
  const s = t.search;
  const upTo = (max: number) => fill(s.budget.upTo, { amount: formatTaka(max, locale) });
  const places = areaOptions(locale);
  const areaNames = query.area.map((area) => areas[area][locale]);
  const audience = audienceOf(query);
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
  const areaChips = query.area.map((area) => ({
    key: area,
    label: areas[area][locale],
    href: href({ area: query.area.filter((other) => other !== area) }),
  }));
  // The bar shows one area, budget and audience; the rest are set in the sheet and listed here to
  // remove.
  const applied = [
    ...(query.near
      ? [{ key: 'near', label: nearLabel(query.near, t), href: href({ near: undefined }) }]
      : []),
    ...(query.by
      ? [
          {
            key: 'by',
            label: fill(s.byDate, { date: formatDay(freeBy(query.by), locale) }),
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
  const listed = [...(areaChips.length > 1 ? areaChips : []), ...applied];
  const anyFilter = Boolean(query.area.length || query.max || audience || applied.length);
  // Phones have no search bar, so area, budget and audience join the removable chips there.
  const phoneApplied = [
    ...areaChips,
    ...(query.max ? [{ key: 'max', label: upTo(query.max), href: href({ max: undefined }) }] : []),
    ...(audience
      ? [
          {
            key: 'audience',
            label: s.audiences[audience],
            href: href({ women: undefined, men: undefined }),
          },
        ]
      : []),
    ...applied,
  ];
  const clearAll = (
    <Link
      href={href({
        area: [],
        near: undefined,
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
      <div className="flex flex-wrap items-center gap-2 md:gap-3">
        <div className="flex rounded-full bg-subtle p-1 max-md:w-full max-md:overflow-x-auto max-md:[scrollbar-width:none]">
          {[undefined, ...categories].map((type) => {
            const active = type ? query.type.includes(type) : query.type.length === 0;
            return (
              <Link
                key={type ?? 'all'}
                href={href({ type: type ? [type] : [] })}
                aria-current={active ? 'true' : undefined}
                className={cn(
                  'relative inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium whitespace-nowrap after:absolute after:inset-x-0 after:-inset-y-1 max-md:flex-1 max-md:shrink-0 max-md:justify-center max-md:px-3',
                  active
                    ? 'bg-surface text-ink shadow-sm shadow-ink/12'
                    : 'text-muted hover:text-ink',
                )}
              >
                {type && <HomeIcon name={type} className="max-md:hidden" />}
                {type ? s.type[type] : s.type.all}
              </Link>
            );
          })}
        </div>
        <div className="flex items-center gap-1 rounded-full border border-line-strong bg-surface p-1 shadow-rest max-md:hidden">
          <Menu
            variant="field"
            label={
              areaNames.length > 1
                ? `${areaNames[0]} +${formatNumber(areaNames.length - 1, locale)}`
                : (areaNames[0] ?? s.area.all)
            }
            active={areaNames.length > 0}
            prefix={s.area.label}
            wide
          >
            {[{ value: undefined, label: s.area.all }, ...places].map(({ value, label }) => (
              <MenuLink
                key={value ?? 'all'}
                href={href({ area: value ? [value] : [] })}
                active={value ? query.area.includes(value) : areaNames.length === 0}
              >
                {label}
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
            label={audience ? s.audiences[audience] : s.allPeople}
            active={!!audience}
            prefix={s.audience}
          >
            {audiences.map((option) => (
              <MenuLink
                key={option}
                active={audience === option}
                href={href(audienceQuery(option))}
              >
                {option ? s.audiences[option] : s.allPeople}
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
            area: [],
            has: [],
            sort: query.sort,
            unknown: query.unknown,
          }).toString()}
          initial={{
            area: query.area,
            near: query.near ?? '',
            max: query.max ? String(query.max) : '',
            audience,
            by: query.by ? freeBy(query.by) : '',
            has: query.has,
          }}
          total={total}
          audiences={audiences.map((value) => ({
            value,
            label: value ? s.audiences[value] : s.allPeople,
          }))}
          areas={places}
          nears={[
            { value: '', label: s.near.any },
            ...commutePlaces.map((place) => ({ value: place, label: t.listing.places[place] })),
          ]}
          budgets={[
            { value: '', label: s.budget.any },
            ...budgetSteps.map((max) => ({ value: String(max), label: upTo(max) })),
          ]}
          features={features.map((feature) => ({
            value: feature,
            label: t.listing.features[feature],
            icon: <HomeIcon name={feature} />,
          }))}
          text={{
            open: s.filtersLabel,
            active: s.filtersActive,
            close: s.sheet.close,
            area: s.area.label,
            anyArea: s.area.all,
            addArea: s.area.add,
            removeFilter: s.removeFilter,
            near: s.near.label,
            budget: s.budget.label,
            features: s.sheet.features,
            audience: s.audience,
            by: s.availableBy,
            clear: s.sheet.clear,
            show: s.sheet.show,
            showOne: s.sheet.showOne,
            showMany: s.sheet.showMany,
          }}
        />
        {anyFilter && <div className="max-md:hidden">{clearAll}</div>}
        <div className="ml-auto max-md:hidden">{sortMenu(false)}</div>
        <div className="ml-auto md:hidden">{sortMenu(true)}</div>
      </div>
      {listed.length > 0 && (
        <ul aria-label={s.applied} className="flex flex-wrap items-center gap-2 max-md:hidden">
          {listed.map((filter) => (
            <li key={filter.key}>
              <RemoveChip href={filter.href} label={filter.label} remove={s.removeFilter} />
            </li>
          ))}
        </ul>
      )}
      {anyFilter && (
        <ul
          aria-label={s.applied}
          className="-mx-4 -my-0.5 flex items-center gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] md:hidden"
        >
          {phoneApplied.map((filter) => (
            <li key={filter.key} className="shrink-0">
              <RemoveChip href={filter.href} label={filter.label} remove={s.removeFilter} />
            </li>
          ))}
          <li className="sticky -right-4 shrink-0 bg-canvas pr-2 pl-1">{clearAll}</li>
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
