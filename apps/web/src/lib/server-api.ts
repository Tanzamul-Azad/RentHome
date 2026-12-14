import 'server-only';
import type { Schema } from './api';

/*
 * How the Next server reads public data from the Django API, directly and not through the browser.
 * `API_URL` is the API's address as this server sees it (http://localhost:8000 with the local
 * Docker stack). A failure throws, so the route's error page shows instead of an empty result.
 */

const TIMEOUT_MS = 8000;

async function request(path: string): Promise<Response> {
  const base = process.env.API_URL;
  if (!base) throw new Error('API_URL is not set, so the server cannot reach the API.');
  return fetch(`${base}${path}`, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

function parse<T>(path: string, schema: Schema<T>, body: unknown): T {
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new Error(`The API sent an unexpected body for ${path}.`);
  return parsed.data;
}

export async function serverGet<T>(path: string, schema: Schema<T>): Promise<T> {
  const response = await request(path);
  if (!response.ok) throw new Error(`The API answered ${response.status} for ${path}.`);
  return parse(path, schema, await response.json());
}

/** Like `serverGet`, but a 404 is an answer: null. */
export async function serverFind<T>(path: string, schema: Schema<T>): Promise<T | null> {
  const response = await request(path);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`The API answered ${response.status} for ${path}.`);
  return parse(path, schema, await response.json());
}
