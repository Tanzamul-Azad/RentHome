import { HttpResponse } from 'msw';
import type { Problem, SessionUser } from '@renthome/contracts';

/** Mock state lives in this tab's localStorage, so a reload keeps it and clearing it resets it. */

export const SESSION = 'mock.session';

export const read = <T>(key: string): T | null => {
  const raw = localStorage.getItem(key);
  return raw ? (JSON.parse(raw) as T) : null;
};

export const write = (key: string, value: unknown) =>
  localStorage.setItem(key, JSON.stringify(value));

export const problem = (status: number, body: Omit<Problem, 'status'>) =>
  HttpResponse.json(
    { status, ...body },
    { status, headers: { 'Content-Type': 'application/problem+json' } },
  );

export const signedInUser = () => read<SessionUser>(SESSION);
