import { ListerPlace, ListerPlaces, type AvailabilityAction } from '@findspace/contracts';
import { api } from '@/lib/api';

/** The signed-in lister's own places (GET /v1/me/places) and their availability changes. */

export const fetchPlaces = () =>
  api('/v1/me/places', { schema: ListerPlaces }).then(({ places }) => places);

export const changeAvailability = (
  place: Pick<ListerPlace, 'id' | 'version'>,
  action: AvailabilityAction,
  idempotencyKey: string,
) =>
  api(`/v1/me/places/${encodeURIComponent(place.id)}/availability`, {
    method: 'POST',
    body: { version: place.version, action },
    schema: ListerPlace,
    idempotencyKey,
  });
