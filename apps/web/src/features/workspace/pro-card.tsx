import { Building2, ChartNoAxesColumn, QrCode, TrendingUp } from 'lucide-react';
import type { WorkspaceProps } from './workspace-page';

const perkIcons = [TrendingUp, QrCode, ChartNoAxesColumn, Building2];

/**
 * Paid owner tools, shown before they are on sale (founder decision, 13 Dec 2026): what each gives,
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
      className="scroll-mt-24 rounded-lg bg-linear-160 from-midnight to-midnight-2 p-5 text-on-midnight sm:p-6"
    >
      <p className="flex items-center justify-between gap-3 text-sm">
        <span className="font-medium">{t.proLabel}</span>
        <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-medium text-canvas">
          {t.soon}
        </span>
      </p>
      <h2 id="pro-title" className="mt-4 text-2xl tracking-tight">
        {t.proTitle}
      </h2>
      {/* Full width below xl: the perks pair up so the card stays short. */}
      <ul className="mt-5 grid gap-3 text-sm md:grid-cols-2 xl:grid-cols-1">
        {t.proPerks.map((perk, i) => {
          const Icon = perkIcons[i] ?? TrendingUp;
          return (
            <li key={perk} className="flex items-center gap-3">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-on-midnight/10">
                <Icon size={16} aria-hidden="true" />
              </span>
              {perk}
            </li>
          );
        })}
      </ul>
      <p className="mt-5 text-xs leading-relaxed text-on-midnight-muted">{t.proNote}</p>
      <button
        type="button"
        aria-pressed={notified}
        onClick={onNotify}
        className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-sm bg-canvas px-4 text-sm font-medium text-navy hover:bg-tint-sky aria-pressed:bg-on-midnight/10 aria-pressed:text-on-midnight"
      >
        {notified ? t.proNotified : t.proNotify}
      </button>
    </section>
  );
}
