import { expect, test } from '@playwright/test';
import { expectNoAxeViolations } from './axe';

test('the mixed row includes a flat, keeps covers distinct and carries the chosen category into search', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en');
  const deck = page.locator('#deck');
  const places = deck.locator('article');
  await expect(places).toHaveCount(5);
  for (const type of ['Flat', 'Room', 'Seat', 'Mess'])
    await expect(deck.locator('h3').filter({ hasText: type }).first()).toBeAttached();
  const sources = await places
    .locator('img')
    .evaluateAll((images) => images.map((i) => i.getAttribute('src')));
  expect(new Set(sources).size).toBe(5);
  if (test.info().project.name === 'phone') {
    await deck.getByRole('button', { name: 'Next place' }).click();
    await expect(deck.getByRole('button', { name: 'Previous place' })).toBeEnabled();
  } else {
    await expect(deck).not.toHaveClass(/deck-animated/);
    expect(
      await places.evaluateAll(
        (cards) => new Set(cards.map((card) => card.getBoundingClientRect().left)).size,
      ),
    ).toBe(5);
  }
  await deck.getByRole('link', { name: 'Flat', exact: true }).click();
  await expect.poll(() => deck.locator('#deckEl').evaluate((el) => el.scrollLeft)).toBe(0);
  await expect(deck.locator('h3')).toHaveText(Array(5).fill(/^Flat in /));
  await expect(deck.locator('.deck-more a')).toHaveAttribute('href', '/en/search?type=flat');
  await deck.locator('.deck-more a').click();
  await expect(page).toHaveURL(/\/en\/search\?type=flat$/);
  await expect(page.locator('.rental-row').first()).toContainText('Flat in');
  if (test.info().project.name === 'phone') {
    const map = page.getByRole('button', { name: 'Map', exact: true });
    await expect(map).toBeVisible();
    await expect(map).not.toHaveCSS('position', 'fixed');
  }
});

test('the selected image opens directly and stays selected after closing', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/listing/s-108');
  const track = page.locator('ul.snap-x');
  const hero = track.locator('li').first();
  await expect
    .poll(() => hero.locator('img').evaluate((el: HTMLImageElement) => el.naturalWidth))
    .toBeGreaterThan(0);
  await hero.getByRole('button').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Photo 1 of 4');
  await page.keyboard.press('Escape');
  if (test.info().project.name === 'desktop') {
    const previews = page.locator('button.group[aria-haspopup="dialog"]');
    await expect(previews).toHaveCount(3);
    await expect
      .poll(() =>
        previews
          .locator('img')
          .evaluateAll((imgs) => imgs.every((el) => (el as HTMLImageElement).naturalWidth > 0)),
      )
      .toBe(true);
    await previews.nth(1).click();
    await expect(dialog).toContainText('Photo 3 of 4');
    await page.keyboard.press('Escape');
    await expect(track.getByRole('listitem').nth(2)).toBeInViewport({ ratio: 0.9 });
  }
});

test('development shows labelled sample quotes that can be stepped through', async ({ page }) => {
  // Production renders the section only once real, permitted quotes exist (see voices.ts).
  test.skip(!!process.env.CI, 'The CI server is a production build, which has no sample quotes');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en');
  const section = page.locator('#voices');
  await section.scrollIntoViewIfNeeded();
  await expect(section).toContainText('these quotes are samples, not real people');
  const next = section.getByRole('button', { name: 'Next story' });
  const previous = section.getByRole('button', { name: 'Previous story' });
  await expect(previous).toBeDisabled();
  await next.click();
  await expect(section.locator('.voice[data-active="true"]')).toContainText('Rafi H.');
  await expect(previous).toBeEnabled();
  await expectNoAxeViolations(page);
});

test('desktop deck stacks and fans out before filtering', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Desktop fan only');
  await page.goto('/en');
  await page.locator('.preloader').waitFor({ state: 'hidden' });
  const deck = page.locator('#deck');
  await expect(deck).toHaveClass(/deck-animated/, { timeout: 12000 });
  const cards = deck.locator('article');
  const spread = () =>
    cards.evaluateAll((list) =>
      Math.abs(list[0]!.getBoundingClientRect().left - list[4]!.getBoundingClientRect().left),
    );
  await page.evaluate(() => window.scrollTo(0, innerHeight * 1.35));
  await expect.poll(spread).toBeLessThan(120);
  await page.evaluate(() => window.scrollTo(0, innerHeight * 2.26));
  await expect.poll(spread).toBeGreaterThan(850);
  await deck.getByRole('link', { name: 'Flat', exact: true }).click();
  await expect(cards.first()).toContainText('Flat in');
  await expect.poll(spread).toBeGreaterThan(850);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(deck).not.toHaveClass(/deck-animated/);
  await expect(deck.locator('#deckEl')).toHaveCSS('overflow-x', 'auto');
});
