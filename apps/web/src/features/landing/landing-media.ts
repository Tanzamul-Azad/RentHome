/**
 * Landing scene media, as chosen for the approved prototype. None of these are listing photos: they are
 * atmosphere (Unsplash photos, a Pexels aerial clip), and the gallery captions describe the picture only.
 */
export const unsplash = (id: string, width = 900) =>
  `https://images.unsplash.com/${id}?w=${width}&q=80&auto=format&fit=crop`;

/** Pexels 39790832, aerial Dhaka at sunset: every size offered, smallest first, as [width, url]. */
export const heroFiles: [number, string][] = [
  [960, 'https://videos.pexels.com/video-files/39790832/16969378_960_540_60fps.mp4'],
  [1280, 'https://videos.pexels.com/video-files/39790832/16969381_1280_720_60fps.mp4'],
  [1920, 'https://videos.pexels.com/video-files/39790832/16969384_1920_1080_60fps.mp4'],
  [2560, 'https://videos.pexels.com/video-files/39790832/16969386_2560_1440_60fps.mp4'],
];
export const heroPoster = (width: number) =>
  `https://images.pexels.com/videos/39790832/4k-dhaka-city-4k-drone-video-dhaka-4k-drone-dhaka-city-4k-drone-39790832.jpeg?auto=compress&cs=tinysrgb&w=${width}`;

export const scenePhotos = {
  statementA: 'photo-1722607760671-0b3555fe53eb',
  statementB: 'photo-1794862545413-be2796a20a86',
  windowCity: 'photo-1519986379742-5bdb7c5ea402',
  windowRoom: 'photo-1622751050423-603a73f1d0bf',
  howFallback: 'photo-1794645865475-75989c17589c',
};

/** Gallery photos in caption order (captions live in the landing messages). */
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

/** Area and campus positions, checked against OpenStreetMap place and POI points. Same order as areaIds. */
export const areaPlaces: { center: [number, number]; radius: number }[] = [
  { center: [90.4208, 23.7652], radius: 600 },
  { center: [90.4335, 23.7603], radius: 560 },
  { center: [90.4462, 23.7672], radius: 500 },
];
export const campusPlaces: [number, number][] = [
  [90.4256, 23.7686],
  [90.4244, 23.7733],
  [90.4496, 23.7989],
];

/** Commute minutes from each campus (rows) to each area (columns), at 9 am. Estimates. */
export const commuteMinutes = [
  [12, 15, 6],
  [18, 22, 15],
  [30, 26, 20],
];
