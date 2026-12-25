import { twMerge } from 'tailwind-merge';

const seen = new Set<string>();

/** Development only: says once which classes undo each other in one list. */
export function reportConflicts(classes: string): void {
  if (seen.has(classes)) return;
  seen.add(classes);
  const kept = new Set(twMerge(classes).split(' '));
  const lost = classes.split(/\s+/).filter((name) => name && !kept.has(name));
  if (lost.length) console.error(`Conflicting classes, "${lost.join(' ')}" loses in: ${classes}`);
}
