'use client';

import { useSyncExternalStore } from 'react';
import type { AssistantQuestion, AssistantReply } from '@findspace/contracts/assistant';
import { ApiError } from '@/lib/api';

/*
 * One conversation per browser tab. It lives here rather than in the panel, so it survives moving
 * between pages, and in sessionStorage, so it survives a reload. Nothing of it is kept on a server.
 * Every page loads this file: contracts come in as types only, as their values bring Zod.
 */

export type Message =
  | { id: number; who: 'person'; text: string }
  | {
      id: number;
      who: 'assistant';
      /** What it said, for the page and for the next question's context. */
      text: string;
      reply: AssistantReply;
    };

export type Problem = 'offline' | 'busy' | 'other';

interface Conversation {
  messages: readonly Message[];
  /** The search the conversation is on. */
  params: string;
  /** The homes in the last answer. */
  shown: readonly string[];
}

interface State extends Conversation {
  open: boolean;
  /** Asked from outside the panel (the hero), before the panel has loaded. */
  pending: string | null;
  waiting: boolean;
  problem: Problem | null;
  opener: HTMLElement | null;
  /** The page it was opened on. */
  openedAt: string | null;
}

const KEY = 'assistant';
const KEPT = 40;
const fresh: Conversation = { messages: [], params: '', shown: [] };
const initial: State = {
  ...fresh,
  open: false,
  pending: null,
  waiting: false,
  problem: null,
  opener: null,
  openedAt: null,
};

let state = initial;
let restored = false;
let request = 0;
const listeners = new Set<() => void>();

const set = (change: Partial<State>) => {
  state = { ...state, ...change };
  listeners.forEach((listener) => listener());
};

function keep() {
  const { messages, params, shown } = state;
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ messages: messages.slice(-KEPT), params, shown }));
  } catch {
    // Private mode or a full store: the conversation still lives as long as the page does.
  }
}

function restore(): Conversation {
  if (restored) return state;
  restored = true;
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Conversation | null;
    return Array.isArray(saved?.messages) ? saved : fresh;
  } catch {
    return fresh;
  }
}

/** Opens the panel, with a question if there is one already. */
export function openAssistant(question?: string) {
  set({
    ...restore(),
    open: true,
    pending: question?.trim() || null,
    opener: document.activeElement instanceof HTMLElement ? document.activeElement : null,
    openedAt: window.location.pathname,
  });
}

export const closeAssistant = () => set({ open: false });

export function takePending(): string | null {
  const { pending } = state;
  if (pending) set({ pending: null });
  return pending;
}

export function clearAssistant() {
  request += 1;
  restored = true;
  set(initial);
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* storage blocked */
  }
}

export function startOver() {
  request += 1;
  set({ ...fresh, waiting: false, problem: null });
  keep();
}

const nextId = () => (state.messages.at(-1)?.id ?? 0) + 1;

interface AskOptions {
  /** The home whose page is open. */
  listing: string | null;
  /** The answer in the page's language. */
  say: (reply: AssistantReply) => string;
}

/** Sends a question. Resolves with the answer, or null when it failed or was overtaken. */
export async function ask(text: string, options: AskOptions): Promise<AssistantReply | null> {
  const question = text.trim();
  if (!question || state.waiting) return null;
  set({ messages: [...state.messages, { id: nextId(), who: 'person', text: question }] });
  return send(options);
}

/** Sends the last question again after a failure. */
export async function send({ listing, say }: AskOptions): Promise<AssistantReply | null> {
  const mine = ++request;
  set({ waiting: true, problem: null });
  const body: AssistantQuestion = {
    turns: state.messages.map(({ who, text }) => ({ who, text })),
    params: state.params,
    shown: [...state.shown],
    listing,
  };
  try {
    const { askAssistant } = await import('./ask-api');
    const reply = await askAssistant(body);
    if (mine !== request) return null;
    set({
      messages: [...state.messages, { id: nextId(), who: 'assistant', text: say(reply), reply }],
      params: reply.search?.params ?? state.params,
      shown:
        reply.search || reply.places.length > 0 ? reply.places.map(({ id }) => id) : state.shown,
      waiting: false,
    });
    keep();
    return reply;
  } catch (error) {
    if (mine !== request) return null;
    const code = error instanceof ApiError ? error.code : null;
    set({
      waiting: false,
      problem: code === 'OFFLINE' ? 'offline' : code === 'RATE_LIMITED' ? 'busy' : 'other',
    });
    return null;
  }
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useAssistant = (): State =>
  useSyncExternalStore(
    subscribe,
    () => state,
    () => initial,
  );

export const useAssistantOpen = (): boolean =>
  useSyncExternalStore(
    subscribe,
    () => state.open,
    () => false,
  );
