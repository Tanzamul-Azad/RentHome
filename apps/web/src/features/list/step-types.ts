import type { AreaId, BlockId, Category, Feature } from '@findspace/contracts';
import type { Locale } from '@findspace/i18n/locales';
import type { Dictionary } from '@/i18n/dictionary';
import type { ExtraOption } from './draft';

/* What the list flow's client steps receive from their pages (list-props.ts). */

export const steps = ['place', 'cost', 'review'] as const;
export type Step = (typeof steps)[number];

export interface BlockOption {
  id: BlockId;
  name: string;
  area: string;
  areaId: AreaId;
}

export interface ListText {
  list: Dictionary['list'];
  categories: Record<Category, string>;
  /** "{category} in {block}" */
  categoryIn: string;
  features: Record<Feature, string>;
  options: Record<ExtraOption, string>;
  suitsTitle: string;
  /** The listing page's wording for floor, bathroom and size. */
  facts: Dictionary['detail']['facts'];
  gender: Dictionary['listing']['gender'];
  perMonth: string;
  perMonthOnly: string;
  unknown: string;
  /** "from {amount}", for a total with an unknown part. */
  from: string;
}

export interface StepProps {
  locale: Locale;
  t: ListText;
  blocks: BlockOption[];
}
