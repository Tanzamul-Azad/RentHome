import { expect, it } from 'vitest';
import { ownerPrices } from '@findspace/contracts';
import { formatTaka } from '@findspace/i18n/format';
import { locales } from '@findspace/i18n/locales';

/** Check copy for the legacy fee schedule still documented in terms, help and the assistant. */
it.each(locales)(
  'keeps legacy fee amounts consistent and the listing entry free (%s)',
  async (locale) => {
    const [site, assistant] = await Promise.all([
      import(`../../../../../packages/i18n/messages/site.${locale}.json`),
      import(`../../../../../packages/i18n/messages/assistant.${locale}.json`),
    ]);
    const { terms, help, list, workspace } = site.default;
    const text = JSON.stringify([terms, help, workspace.proBody, assistant.default.topics]);
    const once = formatTaka(ownerPrices.place, locale);
    const month = formatTaka(ownerPrices.proMonth, locale);
    expect(text).toContain(once);
    expect(text).toContain(month);
    expect(list.intro.body).not.toMatch(/৳[\d০-৯]/);
    for (const [price] of text.matchAll(/৳[\d০-৯]+(?:,[\d০-৯]+)*/g))
      expect([once, month]).toContain(price);
  },
);
