import { setupWorker } from 'msw/browser';
import { authHandlers } from './handlers/auth';
import { reportHandler } from './handlers/report';
import { meHandlers } from './handlers/me';

/** Starts the mock API in the browser. Loaded only when `usingMocks` is true (see lib/api.ts). */
export async function startMocks(): Promise<void> {
  await setupWorker(...authHandlers, ...meHandlers, reportHandler).start({
    onUnhandledFrame: 'bypass',
    quiet: true,
  });
}
