import { setupWorker } from 'msw/browser';
import { authHandlers } from './handlers/auth';

/** Starts the mock API in the browser. Loaded only when `usingMocks` is true (see lib/api.ts). */
export async function startMocks(): Promise<void> {
  await setupWorker(...authHandlers).start({ onUnhandledFrame: 'bypass', quiet: true });
}
