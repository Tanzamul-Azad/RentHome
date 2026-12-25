'use client';

import { userResource } from './user-resource';

/** The ids the signed-in person saved. Changing them is in save-actions.ts, loaded on first use. */
export const savedPlaces = userResource<ReadonlySet<string>>(
  () => import('./me-api').then((api) => api.fetchSaved()).then(({ ids }) => new Set(ids)),
  new Set(),
);
