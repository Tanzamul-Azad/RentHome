import { useState, useSyncExternalStore } from 'react';

// A blocked storage write must still update the preview for this visit.
function subscribe(refresh: () => void) {
  window.addEventListener('storage', refresh);
  window.addEventListener('workspace-change', refresh);
  return () => {
    window.removeEventListener('storage', refresh);
    window.removeEventListener('workspace-change', refresh);
  };
}

export function usePreview<T>(role: 'host' | 'admin', valid: (value: unknown) => value is T) {
  const key = `findspace.preview.${role}.v1`;
  const [fallback, setFallback] = useState<T[]>();
  const raw = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(key);
      } catch {
        return null;
      }
    },
    () => null,
  );
  let items: T[] = [];
  try {
    const parsed: unknown = JSON.parse(raw ?? '[]');
    if (Array.isArray(parsed)) items = parsed.filter(valid);
  } catch {
    /* Ignore damaged demo data. */
  }
  function save(next: T[]) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setFallback(undefined);
      window.dispatchEvent(new Event('workspace-change'));
    } catch {
      setFallback(next);
    }
  }
  return { items: fallback ?? items, save, memory: !!fallback };
}
