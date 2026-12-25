import type { Locale } from '@renthome/i18n/locales';
import type assistantEn from '@renthome/i18n/messages/assistant.en';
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
      import('@renthome/i18n/messages/assistant.bn'),
      import('@renthome/i18n/messages/bn'),
    ]).then(([a, core]) => ({ a: a.default, core: core.default })),
  en: () =>
    Promise.all([
      import('@renthome/i18n/messages/assistant.en'),
      import('@renthome/i18n/messages/en'),
    ]).then(([a, core]) => ({ a: a.default, core: core.default })),
};
