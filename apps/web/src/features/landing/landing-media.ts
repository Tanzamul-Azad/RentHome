import { samplePhoto } from '../listing/sample-photo';

/**
 * Landing scene media, as chosen for the approved prototype. None of these are listing photos: they are
 * atmosphere for the landing and information pages (Unsplash photos).
 */
export const unsplash = (id: string, width = 900) =>
  samplePhoto(`https://images.unsplash.com/${id}?w=${width}&q=80&auto=format&fit=crop`);

export const scenePhotos = {
  statementA: 'photo-1722607760671-0b3555fe53eb',
  statementB: 'photo-1794862545413-be2796a20a86',
  windowCity: 'photo-1519986379742-5bdb7c5ea402',
  windowRoom: 'photo-1622751050423-603a73f1d0bf',
  howFallback: 'photo-1794645865475-75989c17589c',
};

/** Original prototype order. About and List still reference their assigned frames. */
export const galleryPhotos = [
  'photo-1794862545413-be2796a20a86',
  'photo-1722607760671-0b3555fe53eb',
  'photo-1732347211762-7dcb2f1a5fc8',
  'photo-1767330854970-2d5b44fae382',
  'photo-1741243412498-ac2a2bf9728b',
  'photo-1725779333925-1df900a8e1bb',
  'photo-1566668094559-20bae87c4855',
  'photo-1697899131342-2f311347f1c5',
  'photo-1794646255627-f556214ee834',
  'photo-1674801378927-406edef8f3a0',
  'photo-1784886330082-a628b99fae8a',
  'photo-1794645865475-75989c17589c',
];
