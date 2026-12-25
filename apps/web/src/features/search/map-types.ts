/** What the map needs per block, already formatted on the server so the map ships no i18n code. */
export interface MapBlock {
  id: string;
  center: readonly [number, number];
  /** Short marker text: the lowest monthly total in the block. */
  price: string;
  href: string;
  /** Full accessible label: block, count and lowest total. */
  label: string;
}

export interface MapText {
  label: string;
  approx: string;
  offline: string;
  failed: string;
  retry: string;
  empty: string;
}
