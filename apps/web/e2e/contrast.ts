import { expect, type Page } from '@playwright/test';

/**
 * Text over a photo, measured from pixels: axe cannot see the picture behind it. The words are
 * hidden, the part is photographed, and each line is compared with what lies under it (its worst
 * 3 %). WCAG AA: 4.5, or 3 for large text.
 */
export async function expectReadableOverPhoto(page: Page, part: string) {
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== 'running'),
  );
  const box = await page.locator(part).boundingBox();
  if (!box) throw new Error(`Nothing at ${part}`);
  const lines = await page.locator(part).evaluate((root) => {
    const found = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement;
      if (!node.textContent?.trim() || !parent?.checkVisibility({ opacityProperty: true }))
        continue;
      const style = getComputedStyle(parent);
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const { x, y, width, height } of range.getClientRects())
        if (width > 4 && height > 4)
          found.push({
            text: node.textContent.trim().slice(0, 40),
            color: style.color,
            large: parseFloat(style.fontSize) >= 24,
            x,
            y,
            width,
            height,
          });
    }
    return found;
  });
  const hidden = await page.addStyleTag({
    content: `${part} * { color: transparent !important } nextjs-portal { display: none }`,
  });
  const picture = (await page.screenshot({ clip: box, scale: 'css' })).toString('base64');
  await hidden.evaluate((tag) => (tag as HTMLStyleElement).remove());

  const weak = await page.evaluate(
    async ({ picture, lines, box }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${picture}`;
      await image.decode();
      const canvas = new OffscreenCanvas(image.width, image.height);
      const ink = canvas.getContext('2d', { willReadFrequently: true })!;
      const light = (r: number, g: number, b: number) => {
        const [lr, lg, lb] = [r, g, b].map((v) => {
          const c = v / 255;
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        }) as [number, number, number];
        return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
      };
      return lines.flatMap(({ text, color, large, x, y, width, height }) => {
        ink.fillStyle = color;
        ink.clearRect(0, 0, 1, 1);
        ink.fillRect(0, 0, 1, 1);
        const [r = 0, g = 0, b = 0, a = 255] = ink.getImageData(0, 0, 1, 1).data;
        ink.drawImage(image, 0, 0);
        const under = ink.getImageData(x - box.x, y - box.y, width, height).data;
        const ratios = [];
        for (let i = 0; i < under.length; i += 4) {
          const [ur, ug, ub] = [under[i]!, under[i + 1]!, under[i + 2]!];
          const mix = (over: number, below: number) => (over * a + below * (255 - a)) / 255;
          const one = light(mix(r, ur), mix(g, ug), mix(b, ub));
          const two = light(ur, ug, ub);
          ratios.push((Math.max(one, two) + 0.05) / (Math.min(one, two) + 0.05));
        }
        ratios.sort((p, q) => p - q);
        const worst = ratios[Math.floor(ratios.length * 0.03)] ?? 21;
        return worst < (large ? 3 : 4.5) ? [`${text}: ${worst.toFixed(2)}`] : [];
      });
    },
    { picture, lines, box },
  );
  expect(weak).toEqual([]);
}
