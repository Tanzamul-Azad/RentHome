import { audienceQuery, type Audience } from '@findspace/contracts/search-params';

/** The choices held in the sheet. An empty string means "no filter". */
export interface SheetChoice {
  area: string[];
  /** A landmark to be within 30 minutes of. */
  near: string;
  max: string;
  audience: Audience;
  by: string;
  has: string[];
}

export const noChoice: SheetChoice = { area: [], near: '', max: '', audience: '', by: '', has: [] };

/** `base` searched with `choice`, on top of the params the sheet does not control (type, sort). */
export function sheetHref(base: string, keep: string, choice: SheetChoice): string {
  const params = new URLSearchParams(keep);
  if (choice.area.length > 0) params.set('area', choice.area.join(','));
  if (choice.near) params.set('near', choice.near);
  if (choice.max) params.set('max', choice.max);
  const { women, men } = audienceQuery(choice.audience);
  if (women) params.set('women', women);
  if (men) params.set('men', men);
  if (choice.by) params.set('by', choice.by);
  if (choice.has.length > 0) params.set('has', choice.has.join(','));
  const query = params.toString();
  return query ? `${base}?${query}` : base;
}
