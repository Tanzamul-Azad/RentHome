import type { Category, SentBackReason } from '@renthome/contracts';
import type { Dictionary } from '@/i18n/dictionary';
import type { WorkspaceProps } from '@/features/workspace/workspace-page';

/** Everything the review desk needs from the server: the workspace's own data and its words. */
export type DeskProps = WorkspaceProps & {
  d: Dictionary['desk'];
  /** Read before an error by screen readers ("Error:"). */
  errorPrefix: string;
  /** The list's remembered width, or "closed". */
  queue: string | undefined;
  category: Record<Category, string>;
  sentBackReason: Record<SentBackReason, string>;
  reportReason: Dictionary['help']['reportForm']['reasons'];
  costText: { rent: string; service: string; utilities: string; advance: string };
  facts: Dictionary['detail']['facts'];
  gender: Dictionary['listing']['gender'];
  /** Every feature, comfort and rule an owner can tick, by its id. */
  options: Record<string, string>;
  gallery: {
    prevLabel: string;
    nextLabel: string;
    unavailable: string;
    expandLabel: string;
    allLabel: string;
    closeLabel: string;
  };
};

/** Why an action did not go through, as the notice words it. */
export type Problem = keyof Dictionary['desk']['problems'];
