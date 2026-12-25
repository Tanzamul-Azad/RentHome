import { Suspense } from 'react';
import { connection } from 'next/server';
import { SiteHeader } from '@/components/site-header';
import { Assistant } from '@/features/assistant/assistant';
import { SignInPromptHost } from '@/features/saved/sign-in-prompt-host';
import { getDictionary } from '@/i18n/dictionary';
import { readPanel } from '@/lib/panels-server';
import { OwnerData } from './owner-data';
import type { UnitText } from './unit';

export function OwnerPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-canvas" />}>
      <Prepared />
    </Suspense>
  );
}

async function Prepared() {
  const [data, { t }] = await Promise.all([workspaceData(), getDictionary()]);
  return (
    <>
      <OwnerData {...data} resume={t.list.intro.resume} />
      <Assistant locale={data.locale} t={t.common.ask} />
      <SignInPromptHost locale={data.locale} t={t.search.prompt} />
    </>
  );
}

/** What both workspaces, the owner's and the review desk, get from the server. */
export async function workspaceData() {
  await connection();
  const { locale, t } = await getDictionary();
  const unitText: UnitText = {
    categoryIn: t.listing.categoryIn,
    category: t.listing.category,
    photoKind: t.detail.photoKind,
    photoOf: t.detail.photoOf,
    checkNames: t.safetyPage.names,
    from: t.listing.from,
    untitled: t.workspace.untitled,
    unknown: t.detail.cost.unknown,
  };
  return {
    locale,
    unitText,
    now: Date.now(),
    t: {
      ...t.workspace,
      ...t.common,
      ...t.panels,
      skip: t.nav.skip,
      lastMessage: { visit: t.messages.visit, you: t.messages.you },
    },
    header: <SiteHeader locale={locale} t={t} variant="desk" />,
    /** Whether this person folded the sidebar: "open", "closed", or not chosen yet. */
    rail: await readPanel('rail'),
  };
}

export type WorkspaceProps = Awaited<ReturnType<typeof workspaceData>>;
