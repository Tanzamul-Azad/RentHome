import {
  AccountDetails,
  NoContent,
  OwnStory,
  type AccountEdit,
  type StoryInput,
} from '@findspace/contracts';
import { api } from '@/lib/api';

/** The person's own details. Loaded on demand: it brings Zod. */

export const fetchAccount = () => api('/v1/me', { schema: AccountDetails });

export const editAccount = (body: AccountEdit, idempotencyKey: string) =>
  api('/v1/me', { method: 'PATCH', body, schema: AccountDetails, idempotencyKey });

export const deleteAccount = (idempotencyKey: string) =>
  api('/v1/me', { method: 'DELETE', schema: NoContent, idempotencyKey });

export const fetchStory = () => api('/v1/me/story', { schema: OwnStory });

export const saveStory = (body: StoryInput, idempotencyKey: string) =>
  api('/v1/me/story', { method: 'POST', body, schema: OwnStory, idempotencyKey });

export const removeStory = (idempotencyKey: string) =>
  api('/v1/me/story', { method: 'DELETE', schema: NoContent, idempotencyKey });
