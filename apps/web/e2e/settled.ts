import type { Page } from '@playwright/test';

/**
 * Waits for running animations to end. Those tied to the scroll position are left out: they count
 * as running for as long as the page is open.
 */
export const settled = (page: Page) =>
  page.waitForFunction(() =>
    document
      .getAnimations()
      .every((a) => a.playState !== 'running' || !(a.timeline instanceof DocumentTimeline)),
  );
