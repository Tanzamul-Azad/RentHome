import type { WorkspaceProps } from './workspace-page';

/**
 * Paid owner tools, shown before they are on sale (founder decision, 13 Dec 2026): what they are,
 * "Coming soon", and a way to be told. Boosts stay labelled as sponsored.
 */
export function ProCard({
  t,
  notified,
  onNotify,
}: {
  t: WorkspaceProps['t'];
  notified: boolean;
  onNotify: () => void;
}) {
  return (
    <section
      id="pro"
      aria-labelledby="pro-title"
      className="mt-12 flex scroll-mt-24 flex-wrap items-end justify-between gap-x-10 gap-y-5 rounded-lg bg-accent px-5 text-on-midnight py-6 md:px-8 md:py-7"
    >
      <div className="max-w-[62ch]">
        <p className="text-sm text-on-midnight/75">
          {t.proLabel} · {t.soon}
        </p>
        <h2 id="pro-title" className="mt-1 text-2xl tracking-tight">
          {t.proTitle}
        </h2>
        <p className="mt-2 text-[15px] text-on-midnight/85">{t.proBody}</p>
      </div>
      <button
        type="button"
        aria-pressed={notified}
        onClick={onNotify}
        className="inline-flex min-h-11 items-center rounded-sm border border-transparent bg-canvas px-4 text-sm font-medium text-ink hover:bg-surface focus-visible:outline-canvas aria-pressed:bg-transparent aria-pressed:px-0 aria-pressed:text-on-midnight"
      >
        {notified ? t.proNotified : t.proNotify}
      </button>
    </section>
  );
}
