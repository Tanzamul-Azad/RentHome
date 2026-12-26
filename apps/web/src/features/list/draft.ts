'use client';

import { useSyncExternalStore } from 'react';
import type {
  Amenity,
  Bathroom,
  BlockId,
  Category,
  Feature,
  ListerPlace,
  Suit,
} from '@findspace/contracts';
import { clearDraftPhotos } from './draft-photos';
import { toLatinDigits } from '@findspace/i18n/format';

/** A lister's unsent listing, kept in this browser until it is sent to their account. */

/** Answers beyond the searchable features: who it suits, house rules, and what it comes with. */
export const suitOptions = [
  'student',
  'worker',
  'bachelor',
  'family',
] as const satisfies readonly Suit[];
export const ruleOptions = ['smoke', 'guests'] as const;
export const comfortOptions = [
  'water',
  'prepaid',
  'generator',
  'cylinder',
  'balcony',
  'roof',
  'guard',
  'cctv',
  'parking',
  'cook',
  'fridge',
] as const satisfies readonly Amenity[];
const extraOptions = [...suitOptions, ...ruleOptions, ...comfortOptions] as const;
export type ExtraOption = (typeof extraOptions)[number];
export interface Draft {
  resume: 'place' | 'cost' | 'review';
  options: ExtraOption[];
  gate: string;
  authority: 'owner' | 'agent' | null;
  available: string;
  reveal: boolean;
  whatsapp: boolean;
  /** When they like to be called, "HH:MM" each; empty means any time. */
  callFrom: string;
  callTo: string;
  category: Category | null;
  block: BlockId | null;
  gender: 'female' | 'male' | 'any' | null;
  floor: number | null;
  floors: number | null;
  bathroom: Bathroom | null;
  /** How many people share the room, the new renter included. */
  roomShare: number | null;
  sizeSqft: number | null;
  minStayMonths: number | null;
  features: Feature[];
  rent: number | null;
  serviceCharge: number | null;
  utilitiesEstimate: number | null;
  advanceMonths: number | null;
  /** The account's place this draft was saved to, so sending again updates it. */
  placeId: string | null;
}

const KEY = 'findspace.list-draft.v1';
/** An unsent draft set aside while a place already on the account is edited. */
const PARKED = 'findspace.list-draft.parked';

export const emptyDraft: Draft = {
  resume: 'place',
  options: [],
  gate: '',
  authority: null,
  available: '',
  reveal: false,
  whatsapp: false,
  callFrom: '',
  callTo: '',
  category: null,
  block: null,
  gender: null,
  floor: null,
  floors: null,
  bathroom: null,
  roomShare: null,
  sizeSqft: null,
  minStayMonths: null,
  features: [],
  rent: null,
  serviceCharge: null,
  utilitiesEstimate: null,
  advanceMonths: null,
  placeId: null,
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

/** A place on the account as a draft, to finish or correct it. */
function draftFrom(place: ListerPlace): Draft {
  const [callFrom = '', callTo = ''] = place.contact.hours.split('-');
  const known = place.options.filter((option): option is ExtraOption =>
    (extraOptions as readonly string[]).includes(option),
  );
  return {
    ...emptyDraft,
    placeId: place.id,
    category: place.category,
    block: place.block,
    gender: place.gender,
    floor: place.floor,
    floors: place.floors,
    bathroom: place.bathroom,
    roomShare: place.roomShare,
    sizeSqft: place.sizeSqft,
    minStayMonths: place.minStayMonths,
    features: place.features,
    options: known,
    rent: place.rent,
    serviceCharge: place.serviceCharge,
    utilitiesEstimate: place.utilitiesEstimate,
    advanceMonths: place.advanceMonths,
    available: place.availableFrom ?? '',
    gate: place.gateClosesAt?.slice(0, 5) ?? '',
    authority: place.authority,
    reveal: place.contact.reveal,
    whatsapp: place.contact.whatsapp,
    callFrom: callTo ? callFrom : '',
    callTo,
  };
}

/** Opens a place from the account in the list flow. A different unsent draft waits its turn. */
export function editPlace(place: ListerPlace) {
  const current = read();
  if (current.placeId === place.id) return;
  if (isStarted(current) && !current.placeId) {
    try {
      localStorage.setItem(PARKED, JSON.stringify(current));
    } catch {
      // Storage is blocked, so there was no saved draft to keep either.
    }
  }
  saveDraft(draftFrom(place));
}

/** The account has this draft now: start afresh, or bring back the one that was set aside. */
export function finishDraft() {
  let next = emptyDraft;
  try {
    const parked = localStorage.getItem(PARKED);
    if (parked && read().placeId) next = { ...emptyDraft, ...(JSON.parse(parked) as Draft) };
    localStorage.removeItem(PARKED);
  } catch {
    next = emptyDraft;
  }
  saveDraft({ ...next });
}

/** Confirmed sign-out and account switches also forget the parked place. */
export function clearLocalDrafts() {
  clearDraftPhotos();
  cache = { raw: null, draft: emptyDraft };
  memoryOnly = false;
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(PARKED);
  } catch {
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
