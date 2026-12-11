import { lazy } from 'react';

/*
 * The first screen carries only the phone form. Every later step, and the API client with its
 * response checks (Zod), loads on demand; `preloadSteps` fetches them while the person types,
 * so moving on does not wait.
 */

export const loadAuthApi = () => import('./auth-api');
const loadCode = () => import('./code-step');
const loadEmail = () => import('./email-step');
const loadAbout = () => import('./about-step');
const loadLooking = () => import('./looking-step');

export const CodeStep = lazy(() => loadCode().then((m) => ({ default: m.CodeStep })));
export const EmailStep = lazy(() => loadEmail().then((m) => ({ default: m.EmailStep })));
export const AboutStep = lazy(() => loadAbout().then((m) => ({ default: m.AboutStep })));
export const LookingStep = lazy(() => loadLooking().then((m) => ({ default: m.LookingStep })));

/** Fetches the next likely steps once the browser is idle. Failures are ignored: the step retries. */
export function preloadSteps(signedIn: boolean) {
  const run = () => {
    const loads = signedIn ? [loadAbout, loadLooking] : [loadAuthApi, loadCode, loadEmail];
    for (const load of loads) load().catch(() => undefined);
  };
  if ('requestIdleCallback' in window) {
    const id = window.requestIdleCallback(run, { timeout: 3000 });
    return () => window.cancelIdleCallback(id);
  }
  const id = setTimeout(run, 1500);
  return () => clearTimeout(id);
}
