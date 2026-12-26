'use client';

import { useSyncExternalStore } from 'react';
import type { Alert } from '@findspace/contracts';
import { userResource } from './user-resource';

export const savedAlerts = userResource<readonly Alert[]>(
  () => import('./me-api').then((api) => api.fetchAlerts()).then(({ alerts }) => alerts),
  [],
);

/** Keeps a newly created alert, replacing one for the same search. */
export function keepAlert(alert: Alert) {
  savedAlerts.update((alerts) => [...alerts.filter((other) => other.query !== alert.query), alert]);
}

/** The person has opened what this alert found. */
export function markAlertSeen({ id }: Alert) {
  savedAlerts.update((alerts) =>
    alerts.map((alert) => (alert.id === id ? { ...alert, newPlaces: [] } : alert)),
  );
  // If this does not reach the server, the homes are simply new again on the next visit.
  void import('./me-api').then((api) => api.seenAlert(id)).catch(() => undefined);
}

/* The page asks the alert button to open its dialog (after sign-in with `?alert=1`). */
let requested = false;
const requestListeners = new Set<() => void>();

const setRequested = (value: boolean) => {
  requested = value;
  requestListeners.forEach((listener) => listener());
};

export const requestAlertDialog = () => setRequested(true);
export const clearAlertRequest = () => setRequested(false);

export function useAlertRequest(): boolean {
  return useSyncExternalStore(
    (listener) => {
      requestListeners.add(listener);
      return () => requestListeners.delete(listener);
    },
    () => requested,
    () => false,
  );
}
