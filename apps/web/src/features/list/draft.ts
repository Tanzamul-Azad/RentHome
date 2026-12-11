'use client';

import { useSyncExternalStore } from 'react';
import type { BlockId, Category, Feature } from '@renthome/contracts';
import { toLatinDigits } from '@renthome/i18n/format';

/** A lister's unsent listing, kept only in this browser until listing opens at launch. */
export interface Draft {
  category: Category | null;
  block: BlockId | null;
  gender: 'female' | 'male' | 'any' | null;
  floor: number | null;
  floors: number | null;
  features: Feature[];
  rent: number | null;
  serviceCharge: number | null;
  utilitiesEstimate: number | null;
  advanceMonths: number | null;
}

const KEY = 'bharaghor.list-draft.v1';

export const emptyDraft: Draft = {
  category: null,
  block: null,
  gender: null,
  floor: null,
  floors: null,
  features: [],
  rent: null,
  serviceCharge: null,
  utilitiesEstimate: null,
  advanceMonths: null,
};

const listeners = new Set<() => void>();
let cache: { raw: string | null; draft: Draft } = { raw: null, draft: emptyDraft };

function read(): Draft {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    // Storage can be blocked (private mode, settings): the flow still works for this visit.
  }
  if (raw === cache.raw) return cache.draft;
  let draft = emptyDraft;
  try {
    draft = raw ? { ...emptyDraft, ...(JSON.parse(raw) as Partial<Draft>) } : emptyDraft;
  } catch {
    draft = emptyDraft;
  }
  cache = { raw, draft };
  return draft;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

export function useDraft(): Draft {
  return useSyncExternalStore(subscribe, read, () => emptyDraft);
}

export function saveDraft(patch: Partial<Draft>) {
  const next = JSON.stringify({ ...read(), ...patch });
  try {
    localStorage.setItem(KEY, next);
  } catch {
    cache = { raw: next, draft: { ...cache.draft, ...patch } };
  }
  listeners.forEach((listener) => listener());
}

export function isStarted(draft: Draft): boolean {
  return draft.category !== null || draft.block !== null || draft.rent !== null;
}

/** Digits only, Bangla or Latin ("৫৫০০" or "5,500"); empty means not stated. */
export function parseAmount(text: string): number | null | 'invalid' {
  const latin = toLatinDigits(text.trim()).replace(/[,\s]/g, '');
  if (latin === '') return null;
  return /^\d{1,7}$/.test(latin) ? Number(latin) : 'invalid';
}
