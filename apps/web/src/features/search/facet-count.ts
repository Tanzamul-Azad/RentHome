/**
 * What the phone filter sheet needs per listing to count matches before navigating.
 * The server sends one facet per listing of the current type; nothing here identifies a place.
 */
export interface Facet {
  area: string;
  monthly: number;
  /** The monthly total is a lower bound: a part is unknown. */
  partial: boolean;
  gender: string;
  /** The date the place is free from. */
  date: string;
  features: readonly string[];
}

/** The choices held in the sheet. An empty string means "no filter". */
export interface SheetChoice {
  area: string;
  max: string;
  audience: string;
  by: string;
  has: string[];
}

export const noChoice: SheetChoice = { area: '', max: '', audience: '', by: '', has: [] };

/** Mirrors the API's search matching for the filters the sheet controls. */
export function countMatches(
  facets: readonly Facet[],
  choice: SheetChoice,
  includeUnknown: boolean,
): number {
  const max = Number(choice.max);
  return facets.filter(
    (facet) =>
      (!choice.area || facet.area === choice.area) &&
      (!max || (facet.monthly <= max && (includeUnknown || !facet.partial))) &&
      (!choice.audience || facet.gender === choice.audience) &&
      (!choice.by || facet.date <= choice.by) &&
      choice.has.every((feature) => facet.features.includes(feature)),
  ).length;
}

/** The search URL for `choice`, on top of the params the sheet does not control (type, sort). */
export function sheetHref(base: string, keep: string, choice: SheetChoice): string {
  const params = new URLSearchParams(keep);
  if (choice.area) params.set('area', choice.area);
  if (choice.max) params.set('max', choice.max);
  if (choice.audience === 'female') params.set('women', '1');
  if (choice.audience === 'male') params.set('men', '1');
  if (choice.by) params.set('by', choice.by);
  if (choice.has.length > 0) params.set('has', choice.has.join(','));
  const query = params.toString();
  return query ? `${base}?${query}` : base;
}
