'use client';

import { useEffect, useState } from 'react';
import type { PhotoKind } from '@findspace/contracts';
import { newIdempotencyKey } from '@/lib/api';
import {
  photoGeneration,
  draftPhotos,
  saveDraftPhotos,
  useDraftPhotos,
  type DraftPhoto,
} from './draft-photos';
import { addPhoto, coverPhoto, fetchPhotos, removePhoto, type SavedPhoto } from './place-api';
import { preparePhoto } from './prepare-photo';

export const maxPhotos = 15;

/** One photo of the place, on the account already or still on this device. */
export type PlacePhoto = { id: string; kind: PhotoKind } & (
  { url: string; saved: number } | { data: Blob; saved: null }
);

export type PhotoProblem = 'unusable' | 'network' | 'load';

const fromAccount = (photo: SavedPhoto): PlacePhoto => ({
  id: `saved-${photo.id}`,
  kind: photo.kind,
  url: photo.url,
  saved: photo.id,
});

/**
 * The photos of the place being listed, cover first. A place already on the account changes there
 * at once; before that, photos wait on this device until the lister sends the place.
 */
export function usePlacePhotos(placeId: string | null) {
  const waiting = useDraftPhotos(placeId);
  const [account, setAccount] = useState<{ place: string; photos: SavedPhoto[] }>();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<PhotoProblem>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!placeId) return;
    let current = true;
    fetchPhotos(placeId).then(
      (photos) => current && setAccount({ place: placeId, photos }),
      () => current && setProblem('load'),
    );
    return () => {
      current = false;
    };
  }, [placeId, attempt]);

  const saved = placeId && account?.place === placeId ? account.photos : [];
  const photos: PlacePhoto[] = [
    ...saved.map(fromAccount),
    ...waiting.map((photo): PlacePhoto => ({ ...photo, saved: null })),
  ];
  const onAccount = !!placeId && account?.place === placeId;

  async function change(run: () => Promise<SavedPhoto[]>) {
    if (!placeId) return;
    setBusy(true);
    setProblem(undefined);
    try {
      setAccount({ place: placeId, photos: await run() });
    } catch {
      setProblem('network');
    } finally {
      setBusy(false);
    }
  }

  async function add(files: File[], kind: PhotoKind) {
    setBusy(true);
    setProblem(undefined);
    const started = photoGeneration();
    const pending = await draftPhotos(placeId);
    const room = maxPhotos - pending.length - saved.length;
    const ready: DraftPhoto[] = [];
    // One at a time: decoding several large photos together can exhaust a cheap phone.
    for (const file of files.slice(0, room)) {
      const data = await preparePhoto(file);
      if (data) ready.push({ id: newIdempotencyKey(), kind, data });
    }
    if (started !== photoGeneration()) {
      setBusy(false);
      return;
    }
    if (ready.length < files.length) setProblem('unusable');
    if (!placeId || !onAccount) {
      void saveDraftPhotos(placeId, [...pending, ...ready]);
      setBusy(false);
      return;
    }
    for (const [index, photo] of ready.entries()) {
      if (started !== photoGeneration()) break;
      try {
        const place = await addPhoto(placeId, photo);
        setAccount({ place: placeId, photos: place.photos });
      } catch {
        if (started !== photoGeneration()) break;
        // They stay on this device and go up when the place is sent.
        void saveDraftPhotos(placeId, [...pending, ...ready.slice(index)]);
        setProblem('network');
        break;
      }
    }
    setBusy(false);
  }

  function remove(photo: PlacePhoto) {
    if (photo.saved === null)
      void saveDraftPhotos(
        placeId,
        waiting.filter((item) => item.id !== photo.id),
      );
    else if (placeId) void change(() => removePhoto(placeId, photo.saved));
  }

  function cover(photo: PlacePhoto) {
    if (photo.saved === null) {
      const first = waiting.find((item) => item.id === photo.id);
      if (first)
        void saveDraftPhotos(placeId, [first, ...waiting.filter((item) => item !== first)]);
    } else if (placeId) void change(() => coverPhoto(placeId, photo.saved));
  }

  return {
    photos,
    busy,
    problem,
    /** A photo still on this device cannot come before ones on the account. */
    canCover: (photo: PlacePhoto) => photo.saved !== null || saved.length === 0,
    add,
    remove,
    cover,
    retry: () => {
      setProblem(undefined);
      setAttempt((n) => n + 1);
    },
  };
}
