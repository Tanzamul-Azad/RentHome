/** Today in Dhaka, "YYYY-MM-DD". */
export const dhakaDay = (at: number) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka', dateStyle: 'short' }).format(at);

/** The month `by` months later (or earlier) than "YYYY-MM". */
export function shiftMonth(month: string, by: number): string {
  const [year = 0, number = 1] = month.split('-').map(Number);
  return new Date(Date.UTC(year, number - 1 + by, 1)).toISOString().slice(0, 7);
}

/** The first month the book takes; the API refuses anything before it too. */
export const FIRST_MONTH = '2026-01';
