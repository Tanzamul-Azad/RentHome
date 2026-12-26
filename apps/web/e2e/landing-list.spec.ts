import { expect, test } from '@playwright/test';
import { expectNoAxeViolations } from './axe';
import { expectReadableOverPhoto } from './contrast';

test('the landing opens results for the choices shown in the search form', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/bn');
  await expect(page.locator('html')).toHaveClass(/no-motion/);
  await expectReadableOverPhoto(page, 'body header:not(main header)');
  await expectNoAxeViolations(page, 'body header:not(main header)');
  await page
    .locator('#tabs label')
    .filter({ has: page.locator('[value="room"]') })
    .click();
  await page.locator('#hero-area').selectOption('banasree');
  await page.locator('#hero-budget').selectOption('10000');
  await page.locator('#hero-for').selectOption('');
  await page.locator('#heroGo').click();
  await expect(page).toHaveURL(
    (url) =>
      url.pathname === '/bn/search' &&
      url.searchParams.get('type') === 'room' &&
      url.searchParams.get('area') === 'banasree' &&
      url.searchParams.get('max') === '10000' &&
      !url.searchParams.get('women'),
  );
});

test('the example cost receipt is readable as a description list', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/about');
  await expectNoAxeViolations(page);
});

test('the first-visit cover releases the page even when application scripts fail', async ({
  page,
}) => {
  await page.route('**/_next/**/*.js*', (route) => route.abort());
  await page.addInitScript(() => {
    const observer = new MutationObserver(() => {
      const root = document.documentElement;
      if (!root?.classList.contains('pl-on')) return;
      root.dataset.coverArmed = 'true';
      observer.disconnect();
    });
    observer.observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });
  });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/en', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('html')).toHaveAttribute('data-cover-armed', 'true');
  await expect(page.locator('.preloader')).toBeHidden();
  await expect(page.locator('#deck h2')).toBeVisible();
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page).toHaveURL(/\/en\/search\?type=seat/);
});

test('Save-Data keeps the listing deck usable without video, a map or pinned scrolling', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'connection', { value: { saveData: true } });
  });
  await page.goto('/en');
  await expect(page.locator('html')).toHaveClass(/no-motion/);
  await expect(page.locator('html')).toHaveClass(/no-map/);
  // No clip is fetched: the hero stays on its photos.
  const clips = page.locator('.hero video');
  await expect(clips).toHaveCount(3);
  expect(
    await clips.evaluateAll((all: HTMLVideoElement[]) => all.map((v) => v.currentSrc)),
  ).toEqual(['', '', '']);
  const cards = page.locator('#deckEl .card');
  await expect(cards).toHaveCount(5);
  // The row streams in: it is in the document before it is on the page.
  await expect(cards.first()).toBeVisible();
  const positions = await cards.evaluateAll((items) =>
    items.map((el) => {
      const { x, y } = el.getBoundingClientRect();
      return `${x},${y}`;
    }),
  );
  expect(new Set(positions).size).toBe(5);
});

test('an owner can finish a draft with storage writes blocked and without Map.groupBy', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(Map, 'groupBy', { value: undefined });
    Storage.prototype.setItem = () => {
      throw new DOMException('Storage full', 'QuotaExceededError');
    };
  });
  await page.goto('/bn/list/place');
  const submit = page.getByRole('main').locator('form button[type=submit]');
  await submit.click();
  await expect(page.locator('input[name=category]').first()).toBeFocused();
  await page.locator('select[name=area]').selectOption('rampura');
  for (const [name, value] of [
    ['category', 'room'],
    ['block', 'east-rampura'],
    ['gender', 'any'],
    ['bathroom', 'shared'],
  ]) {
    const radio = page.locator(`input[name="${name}"][value="${value}"]`);
    await radio.locator('..').click();
    await expect(radio).toBeChecked();
  }
  await page.locator('input[name=floor]').fill('৩');
  await page.locator('input[name=floors]').fill('৬');
  await submit.click();
  await expect(page).toHaveURL(/\/list\/cost$/);
  await submit.click();
  const rent = page.locator('input[name=rent]');
  await expect(rent).toBeFocused();
  await rent.fill('৫৫০০');
  await submit.click();
  await expect(page).toHaveURL(/\/list\/review$/);
  await expect(page.getByRole('main')).toContainText('৫,৫০০');
  // Nothing could be stored, so the page says so and the answers stay while it is open.
  await expect(page.getByRole('main')).toContainText('ব্রাউজার খসড়াটা রাখতে পারেনি');
  await submit.click();
  await expect(page.locator('input[name=available]')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByRole('main').getByRole('alert')).toContainText('কয়েকটা উত্তর বাকি');
});

test('the building keeps one caption readable on forward and reverse scroll without remote surfaces', async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.context().route('https://dl.polyhaven.org/**', (route) => route.abort());
  await page.goto('/en', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('html')).toHaveClass(/how-story/, { timeout: 15000 });
  const chapter = page.locator('#how');
  for (const [progress, index] of [
    [0.67, 2],
    [0.94, 3],
    [0.33, 1],
    [0.06, 0],
  ] as const) {
    await chapter.evaluate((el, fraction) => {
      // The map card rises over the end of the story, by this much.
      const next = document.querySelector('#areas');
      const overlap = next ? parseFloat(getComputedStyle(next).marginTop) : 0;
      window.scrollTo(
        0,
        el.getBoundingClientRect().top +
          window.scrollY +
          (el.clientHeight - window.innerHeight + overlap) * fraction,
      );
    }, progress);
    const captions = chapter.locator('.how-txt');
    await expect(captions.nth(index)).toHaveCSS('opacity', '1', { timeout: 10000 });
    await expect(captions.nth(index)).toBeInViewport({ ratio: 0.95 });
    await expect
      .poll(() =>
        captions.evaluateAll(
          (items) => items.filter((el) => Number(getComputedStyle(el).opacity) > 0.1).length,
        ),
      )
      .toBe(1);
  }
});

test('the live count follows the area chosen in the search, and opens the same places', async ({
  page,
}) => {
  await page.goto('/en');
  const live = page.getByRole('group', { name: 'Live from Find Space' });
  await expect(live.getByRole('link')).toContainText('listings across Dhaka');
  await page.locator('#hero-area').selectOption('dhanmondi');
  const link = live.getByRole('link', { name: /listings in Dhanmondi/ });
  await expect(link).toHaveAttribute('href', '/en/search?area=dhanmondi');
  const count = Number((await link.innerText()).match(/\d+/)?.[0]);
  const answer = await page.request.get('/api/v1/listings/count?area=dhanmondi');
  expect(await answer.json()).toEqual({ total: count });
});
