import { expect, it } from 'vitest';
import { ownerPrices } from '@renthome/contracts';
import { formatTaka } from '@renthome/i18n/format';
import { locales } from '@renthome/i18n/locales';

/** Terms, help and the assistant name the prices in their sentences: they must match ADR 0019. */
it.each(locales)('names no other price than what owners pay (%s)', async (locale) => {
  const [site, assistant] = await Promise.all([
    import(`../../../../../packages/i18n/messages/site.${locale}.json`),
    import(`../../../../../packages/i18n/messages/assistant.${locale}.json`),
  ]);
  const { terms, help, list, workspace } = site.default;
  const text = JSON.stringify([
    terms,
    help,
    list.intro,
    workspace.proBody,
    assistant.default.topics,
  ]);
  const once = formatTaka(ownerPrices.place, locale);
  const month = formatTaka(ownerPrices.proMonth, locale);
  expect(text).toContain(once);
  expect(text).toContain(month);
  for (const [price] of text.matchAll(/৳[\d০-৯]+(?:,[\d০-৯]+)*/g))
    expect([once, month]).toContain(price);
});
