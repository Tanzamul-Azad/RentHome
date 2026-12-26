import type { Category, Overview, SentBackReason, StaffSection } from '@findspace/contracts';
import type { Dictionary } from '@/i18n/dictionary';
import type { WorkspaceProps } from '@/features/workspace/workspace-page';
import type { Fetched } from './use-fetched';

/** Everything the console needs from the server: the workspace's own data and its words. */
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
  occupation: Record<string, string>;
  /** What a question from the help page can be about. */
  topics: Record<string, string>;
  gallery: {
    prevLabel: string;
    nextLabel: string;
    unavailable: string;
    expandLabel: string;
    allLabel: string;
    closeLabel: string;
  };
};

export type ConsoleData = DeskProps & {
  /** What this member of staff may open. */
  sections: StaffSection[];
};

/** What every section of the console gets. */
export interface SectionProps {
  data: ConsoleData;
  /** After the section in the address: "#people/u-1" gives ["u-1"]. */
  path: string[];
  overview: Fetched<Overview>;
  /** One line at the top: a confirmation, or what went wrong. */
  say: (notice: { ok: boolean; text: string }) => void;
}

/** Why an action did not go through, as the notice words it. */
export type Problem = keyof Dictionary['desk']['problems'];
