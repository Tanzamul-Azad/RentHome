import { z } from 'zod';

/** What something written to the team from the help page is about. */
export const QuestionTopic = z.enum(['account', 'privacy', 'listing', 'other']);
export type QuestionTopic = z.infer<typeof QuestionTopic>;

export interface AdvertisingProposal {
  organization: string;
  name: string;
  email: string;
  area: string;
  budget: string;
  proposal: string;
}
