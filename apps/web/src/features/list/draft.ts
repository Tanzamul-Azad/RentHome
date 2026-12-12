'use client';

import { useSyncExternalStore } from 'react';
import type { BlockId, Category, Feature } from '@renthome/contracts';
import { toLatinDigits } from '@renthome/i18n/format';

/** A lister's unsent listing, kept only in this browser until listing opens at launch. */
export const extraOptions = [
  'student',
  'worker',
  'family',
  'smoke',
  'guests',
  'water',
  'guard',
  'parking',
  'roof',
] as const;
export type ExtraOption = (typeof extraOptions)[number];
export interface Draft {
  resume: 'place' | 'cost' | 'review';
  options: ExtraOption[];
  gate: string;
  authority: 'owner' | 'agent' | null;
  available: string;
  reveal: boolean;
  whatsapp: boolean;
  call: string;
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
  resume: 'place',
  options: [],
  gate: '',
  authority: null,
  available: '',
  reveal: false,
  whatsapp: false,
  call: '',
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
let memoryOnly = false;

function read(): Draft {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    // Storage can be blocked (private mode, settings): the flow still works for this visit.
    return cache.draft;
  }
  if (memoryOnly) return cache.draft;
  if (raw === cache.raw) return cache.draft;
  let draft = emptyDraft;
  try {
    draft = raw ? { ...emptyDraft, ...(JSON.parse(raw) as Partial<Draft>) } : emptyDraft;
    if (!Array.isArray(draft.options) || !Array.isArray(draft.features)) throw new Error();
    if (!['place', 'cost', 'review'].includes(draft.resume)) draft.resume = 'place';
    if (
      raw &&
      !Object.hasOwn(JSON.parse(raw), 'resume') &&
      draft.category &&
      draft.gender &&
      draft.block
    )
      draft.resume = draft.rent === null ? 'cost' : 'review';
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

export function useMemoryOnlyDraft() {
  return useSyncExternalStore(
    subscribe,
    () => memoryOnly,
    () => false,
  );
}

export function saveDraft(patch: Partial<Draft>) {
  const draft = { ...read(), ...patch };
  const raw = JSON.stringify(draft);
  try {
    localStorage.setItem(KEY, raw);
    cache = { raw, draft };
    memoryOnly = false;
  } catch {
    // Keep the last value actually seen in storage so the next read retains the in-memory edit.
    cache = { raw: cache.raw, draft };
    memoryOnly = true;
  }
  listeners.forEach((listener) => listener());
}

export function isStarted(draft: Draft): boolean {
  return Object.entries(draft).some(
    ([key, value]) =>
      key !== 'resume' &&
      (Array.isArray(value) ? value.length > 0 : value !== emptyDraft[key as keyof Draft]),
  );
}

/** Digits only, Bangla or Latin ("৫৫০০" or "5,500"); empty means not stated. */
export function parseAmount(text: string): number | null | 'invalid' {
  const latin = toLatinDigits(text.trim()).replace(/[,\s]/g, '');
  if (latin === '') return null;
  return /^\d{1,7}$/.test(latin) ? Number(latin) : 'invalid';
}
