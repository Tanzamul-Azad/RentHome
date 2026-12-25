import { AccountDetails, NoContent, type AccountEdit } from '@renthome/contracts';
import { api } from '@/lib/api';

/** The person's own details. Loaded on demand: it brings Zod. */

export const fetchAccount = () => api('/v1/me', { schema: AccountDetails });

export const editAccount = (body: AccountEdit, idempotencyKey: string) =>
  api('/v1/me', { method: 'PATCH', body, schema: AccountDetails, idempotencyKey });

export const deleteAccount = (idempotencyKey: string) =>
  api('/v1/me', { method: 'DELETE', schema: NoContent, idempotencyKey });
