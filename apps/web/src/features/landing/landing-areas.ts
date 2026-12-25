/** The areas chapter's choices, shared by the server's first drawing and the page's script. */

export const campusIds = ['du', 'nsu', 'bracu', 'ewu', 'jnu'] as const;
export type CampusId = (typeof campusIds)[number];

export interface AreaRow {
  id: string;
  name: string;
  /** Rough middle, [lng, lat]. */
  center: [number, number];
  vacant: number;
  /** Estimated minutes to each campus; empty when the API could not say. */
  minutes: Partial<Record<CampusId, number>>;
}

/** Part of an area with something vacant. */
export interface Zone {
  center: readonly [number, number];
  count: number;
}

/** How many areas are listed at once; phones lay them over the map, so fewer. */
export const listed = { wide: 5, small: 3 };

/** Areas with something vacant first, then the nearest to the campus. */
export function byDistance(rows: AreaRow[], campus: CampusId): AreaRow[] {
  const minutes = (row: AreaRow) => row.minutes[campus] ?? Infinity;
  return rows.toSorted(
    (a, b) =>
      Number(b.vacant > 0) - Number(a.vacant > 0) ||
      (minutes(a) === minutes(b) ? 0 : minutes(a) - minutes(b)),
  );
}
