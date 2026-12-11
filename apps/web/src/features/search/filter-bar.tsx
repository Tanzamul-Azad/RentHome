import Link from 'next/link';
import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import {
  areaIds,
  areas,
  budgetSteps,
  categories,
  searchQueryToParams,
  sorts,
  type Feature,
  type SearchQuery,
} from '@renthome/contracts';
import { fill, formatTaka } from '@renthome/i18n/format';
import type { Locale } from '@renthome/i18n/locales';
import { cn } from '@renthome/ui/cn';
import type { Dictionary } from '@/i18n/dictionary';
import { chipBase, chipState } from './chip';
import { sheetFacets } from './facets';
import { FilterSheet } from './filter-sheet';
import { Menu } from './menu';
import { searchHref } from './href';

const chipFeatures: Feature[] = ['gas_line', 'ips', 'lift'];

interface FilterBarProps {
  locale: Locale;
  query: SearchQuery;
  t: Dictionary;
}

/**
 * From 768 px every control is a link: filters work without client JavaScript and every search can be shared.
 * Below 768 px the chips collapse into a bottom sheet and sort becomes a compact menu.
 */
export async function FilterBar({ locale, query, t }: FilterBarProps) {
  const href = (patch: Partial<SearchQuery>) => searchHref(locale, query, patch);
  const s = t.search;
  const upTo = (max: number) => fill(s.budget.upTo, { amount: formatTaka(max, locale) });
  const budgetLabel = query.max ? upTo(query.max) : s.budget.any;
  const sortMenu = (compact: boolean) => (
    <Menu
      label={s.sort[query.sort]}
      active={false}
      prefix={s.sort.label}
      align="end"
      compact={compact}
    >
      {sorts.map((sort) => (
        <MenuLink key={sort} href={href({ sort })} active={query.sort === sort}>
          {s.sort[sort]}
        </MenuLink>
      ))}
    </Menu>
  );

  return (
    <nav aria-label={s.filtersLabel} className="flex flex-wrap items-center gap-2">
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
                active
                  ? 'bg-surface text-ink shadow-sm shadow-ink/12'
                  : 'hover:text-ink',
              )}
            >
              {type ? s.type[type] : s.type.all}
            </Link>
          );
        })}
      </div>

      <span aria-hidden="true" className="mx-1 h-6 w-px bg-line max-md:hidden" />

      <div className="contents max-md:hidden">
        <Menu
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

        <Menu label={budgetLabel} active={Boolean(query.max)} prefix={s.budget.label}>
          {[undefined, ...budgetSteps].map((max) => (
            <MenuLink key={max ?? 'any'} href={href({ max })} active={query.max === max}>
              {max ? upTo(max) : s.budget.any}
            </MenuLink>
          ))}
        </Menu>

        <Chip href={href({ women: query.women ? undefined : '1' })} active={Boolean(query.women)}>
          {s.womenOnly}
        </Chip>
        {chipFeatures.map((feature) => {
          const active = query.has.includes(feature);
          const has = active ? query.has.filter((f) => f !== feature) : [...query.has, feature];
          return (
            <Chip key={feature} href={href({ has })} active={active}>
              {t.listing.features[feature]}
            </Chip>
          );
        })}

        <div className="ml-auto">{sortMenu(false)}</div>
      </div>

      <FilterSheet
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
          women: Boolean(query.women),
          has: query.has,
        }}
        facets={await sheetFacets(query)}
        areas={[
          { value: '', label: s.area.all },
          ...areaIds.map((area) => ({ value: area, label: areas[area][locale] })),
        ]}
        budgets={[
          { value: '', label: s.budget.any },
          ...budgetSteps.map((max) => ({ value: String(max), label: upTo(max) })),
        ]}
        features={chipFeatures.map((feature) => ({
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
          women: s.womenOnly,
          clear: s.sheet.clear,
          showOne: s.sheet.showOne,
          showMany: s.sheet.showMany,
        }}
      />
      <div className="ml-auto md:hidden">{sortMenu(true)}</div>
    </nav>
  );
}

function Chip({ href, active, children }: { href: string; active: boolean; children: ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? 'true' : undefined}
      className={cn(chipBase, chipState(active))}
    >
      {active && <Check aria-hidden="true" className="size-4" strokeWidth={2} />}
      {children}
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
