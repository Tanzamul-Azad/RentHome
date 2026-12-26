import type { PhotoKind } from '@findspace/contracts';
import { api, ApiError, type Schema } from '@/lib/api';
import { callHours } from '@/lib/call-hours';
import { saveDraft, type Draft } from './draft';
import {
  photoGeneration,
  attachDraftPhotos,
  draftPhotos,
  saveDraftPhotos,
  type DraftPhoto,
} from './draft-photos';

/**
 * Saves the list flow's draft and photos to the signed-in account (/v1/me/places) and sends the
 * place for review. Without the schema library, like the rest of the flow: only the parts used
 * here are read back.
 */

export interface SavedPhoto {
  id: number;
  url: string;
  kind: PhotoKind;
}

interface Saved {
  id: string;
  version: number;
  missing: string[];
  photos: SavedPhoto[];
}

const saved: Schema<Saved> = {
  safeParse(value) {
    const body = value as Partial<Saved> | null;
    return body &&
      typeof body.id === 'string' &&
      typeof body.version === 'number' &&
      Array.isArray(body.missing) &&
      Array.isArray(body.photos)
      ? { success: true, data: body as Saved }
      : { success: false };
  },
};

const place = (id: string) => `/v1/me/places/${encodeURIComponent(id)}`;

/** The draft as the API names its answers; empty answers are sent as unknown. */
export function placeBody(draft: Draft) {
  return {
    category: draft.category,
    block: draft.block,
    gender: draft.gender,
    rent: draft.rent,
    serviceCharge: draft.serviceCharge,
    utilitiesEstimate: draft.utilitiesEstimate,
    advanceMonths: draft.advanceMonths,
    features: draft.features,
    options: draft.options,
    availableFrom: draft.available || null,
    gateClosesAt: draft.gate || null,
    floor: draft.floor,
    floors: draft.floors,
    bathroom: draft.bathroom,
    roomShare: draft.roomShare,
    sizeSqft: draft.sizeSqft,
    minStayMonths: draft.minStayMonths,
    ...(draft.authority ? { authority: draft.authority } : {}),
    contact: {
      reveal: draft.reveal,
      whatsapp: draft.whatsapp,
      hours: callHours(draft.callFrom, draft.callTo),
    },
  };
}

export const fetchPhotos = (id: string) =>
  api(place(id), { schema: saved }).then((found) => found.photos);

/** Adds one photo. Sending the same one again is fine: the server already has it. */
export async function addPhoto(id: string, photo: DraftPhoto): Promise<Saved> {
  try {
    return await api(`${place(id)}/photos?kind=${photo.kind}`, {
      method: 'POST',
      body: photo.data,
      schema: saved,
      idempotencyKey: photo.id,
    });
  } catch (error) {
    if (error instanceof ApiError && error.code === 'PHOTO_DUPLICATE')
      return api(place(id), { schema: saved });
    throw error;
  }
}

export const removePhoto = (id: string, photo: number) =>
  api(`${place(id)}/photos/${photo}`, { method: 'DELETE', schema: saved }).then((p) => p.photos);

export const coverPhoto = (id: string, photo: number) =>
  api(`${place(id)}/photos/${photo}/cover`, { method: 'POST', schema: saved }).then(
    (p) => p.photos,
  );

export type SendResult = { id: string; sent: boolean };

/**
 * Creates the place (or updates the one this draft already made), uploads its photos one by one,
 * then sends it for review when nothing required is missing. What succeeded is remembered, so
 * trying again carries on from there. `key` is one per place, so a lost answer never makes two.
 */
export async function sendDraft(
  draft: Draft,
  key: string,
  onPhoto: (sending: number, total: number) => void,
  ownerPhone?: string,
): Promise<SendResult> {
  const started = photoGeneration();
  const ensureCurrent = () => {
    if (started !== photoGeneration()) throw new Error('Draft session changed');
  };
  const body = placeBody(draft);
  let id = draft.placeId;
  if (!id) {
    const made = await api('/v1/me/places', {
      method: 'POST',
      body,
      schema: saved,
      idempotencyKey: key,
    });
    id = made.id;
    ensureCurrent();
    await attachDraftPhotos(id);
    ensureCurrent();
    saveDraft({ placeId: id });
  }
  // A repeated create answers with the first attempt's place, so the latest answers go in here.
  const before = await api(place(id), { schema: saved });
  let current = await api(place(id), {
    method: 'PATCH',
    body: { ...body, version: before.version },
    schema: saved,
  });

  const waiting = await draftPhotos(id);
  for (const [index, photo] of waiting.entries()) {
    ensureCurrent();
    onPhoto(index + 1, waiting.length);
    current = await addPhoto(id, photo);
    ensureCurrent();
    await saveDraftPhotos(id, waiting.slice(index + 1));
  }

  ensureCurrent();
  if (current.missing.length) return { id, sent: false };
  await api(`${place(id)}/submit`, {
    method: 'POST',
    body: { version: current.version, ownerPhone },
    schema: saved,
  });
  return { id, sent: true };
}
