import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

/**
 * WCAG 2.1 A/AA problems on the settled screen (not a dialog halfway through fading in).
 * `overPhoto` leaves out a part whose text lies on glass over a photo: axe mixes the glass with the
 * page's colour instead of the photo's, so measure its contrast with expectReadableOverPhoto.
 */
export async function expectNoAxeViolations(page: Page, overPhoto?: string) {
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== 'running'),
  );
  const axe = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']);
  if (overPhoto) axe.exclude(overPhoto);
  const results = await axe.analyze();
  expect(
    results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
  ).toEqual([]);
}
