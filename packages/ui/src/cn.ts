import { clsx, type ClassValue } from 'clsx';

/** Filled in by the app's bundler; this package has no Node types. */
declare const process: { env: { NODE_ENV?: string } };

/**
 * Joins class names. It does not settle conflicts ("p-2 p-4"), because the merger that does weighs 9 KB
 * on every page; development reports a conflict instead, so it is fixed where it is written.
 */
export function cn(...inputs: ClassValue[]): string {
  const classes = clsx(inputs);
  if (process.env.NODE_ENV === 'development')
    void import('./cn-conflicts').then(({ reportConflicts }) => reportConflicts(classes));
  return classes;
}
