import { z } from 'zod';
import { AreaId } from './areas';

/* How it went for people, in their own words. Shown after staff read it, with a first name only. */

export const storyRoles = ['renter', 'owner'] as const;
export const StoryRole = z.enum(storyRoles);
export type StoryRole = z.infer<typeof StoryRole>;

export const Story = z.object({
  id: z.number().int(),
  firstName: z.object({ bn: z.string(), en: z.string() }),
  role: StoryRole,
  text: z.string(),
  /** The language it was written in; it is never translated. */
  language: z.enum(['bn', 'en']),
  area: AreaId.nullable(),
  /** Made up for the pilot: the page must say so. */
  sample: z.boolean(),
});
export type Story = z.infer<typeof Story>;

export const Stories = z.object({ stories: z.array(Story) });
export type Stories = z.infer<typeof Stories>;

export const STORY_MIN = 20;
export const STORY_MAX = 280;

export const StoryInput = z.object({
  role: StoryRole,
  text: z.string().min(STORY_MIN).max(STORY_MAX),
  area: AreaId.nullable(),
});
export type StoryInput = z.infer<typeof StoryInput>;

export const OwnStory = z.object({
  story: StoryInput.extend({ status: z.enum(['waiting', 'published', 'declined']) }).nullable(),
});
export type OwnStory = z.infer<typeof OwnStory>;
