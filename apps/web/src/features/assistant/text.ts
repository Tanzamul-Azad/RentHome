import type { Locale } from '@findspace/i18n/locales';
import type assistantEn from '@findspace/i18n/messages/assistant.en';
import type { Dictionary } from '@/i18n/dictionary';

/** The assistant's own words, and the shared ones its homes, hearts and alerts use. */
export interface AssistantText {
  a: typeof assistantEn;
  core: Pick<Dictionary, 'search' | 'listing'>;
}

/** Loaded when the panel first opens, so no page carries them. */
export const loadText: Record<Locale, () => Promise<AssistantText>> = {
  bn: () =>
    Promise.all([
      import('@findspace/i18n/messages/assistant.bn'),
      import('@findspace/i18n/messages/bn'),
    ]).then(([a, core]) => ({ a: a.default, core: core.default })),
  en: () =>
    Promise.all([
      import('@findspace/i18n/messages/assistant.en'),
      import('@findspace/i18n/messages/en'),
    ]).then(([a, core]) => ({ a: a.default, core: core.default })),
};
