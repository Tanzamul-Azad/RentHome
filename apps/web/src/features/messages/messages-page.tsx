import { PageMain } from '@/components/page-main';
import { getDictionary } from '@/i18n/dictionary';
import { readPanel } from '@/lib/panels-server';
import { Messages } from './messages';

/** The words and the remembered list width; the conversations themselves load in the browser. */
async function messagesData() {
  const [{ locale, t }, remembered] = await Promise.all([getDictionary(), readPanel('inbox')]);
  return {
    locale,
    remembered,
    t: t.messages,
    person: t.art.person,
    panels: t.panels,
    words: { category: t.listing.category, categoryIn: t.listing.categoryIn },
  };
}

export type MessagesProps = Awaited<ReturnType<typeof messagesData>>;

export async function MessagesPage() {
  return (
    <PageMain>
      <Messages {...await messagesData()} />
    </PageMain>
  );
}
