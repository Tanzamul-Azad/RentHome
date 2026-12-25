// Existing stock renditions are local for the demo. Keep public fixture URLs
// in the contract, and leave any owner-uploaded media alone.
const samples = new Map([
  ['photo-1622751050423-603a73f1d0bf', '/sample/photo-1622751050423-603a73f1d0bf.webp'],
  ['photo-1697899131342-2f311347f1c5', '/sample/photo-1697899131342-2f311347f1c5.webp'],
  ['photo-1722607760671-0b3555fe53eb', '/sample/photo-1722607760671-0b3555fe53eb.webp'],
  ['photo-1725779333925-1df900a8e1bb', '/sample/photo-1725779333925-1df900a8e1bb.avif'],
  ['photo-1732347211762-7dcb2f1a5fc8', '/sample/photo-1732347211762-7dcb2f1a5fc8.webp'],
  ['photo-1741243412498-ac2a2bf9728b', '/sample/photo-1741243412498-ac2a2bf9728b.webp'],
  ['photo-1784886330082-a628b99fae8a', '/sample/photo-1784886330082-a628b99fae8a.webp'],
  ['photo-1787784543094-38d1ad52db3a', '/sample/photo-1787784543094-38d1ad52db3a.avif'],
  ['photo-1794645865475-75989c17589c', '/sample/photo-1794645865475-75989c17589c.avif'],
  ['photo-1794646255627-f556214ee834', '/sample/photo-1794646255627-f556214ee834.avif'],
  ['photo-1794862545413-be2796a20a86', '/sample/photo-1794862545413-be2796a20a86.avif'],
]);

export function samplePhoto(src: string) {
  const id = /^https:\/\/images\.unsplash\.com\/(photo-[\da-f-]+)\?/.exec(src)?.[1];
  return (id && samples.get(id)) || src;
}
