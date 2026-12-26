import 'server-only';
import { areaIds, areas, type AreaId } from '@findspace/contracts';
import type { Locale } from '@findspace/i18n/locales';

/** Every area in one language, in reading order, for menus and pickers. */
export function areaOptions(locale: Locale): { value: AreaId; label: string }[] {
  return areaIds
    .map((value) => ({ value, label: areas[value][locale] }))
    .sort((a, b) => a.label.localeCompare(b.label, locale));
}
