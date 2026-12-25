/**
 * Gets a picked photo ready to upload: turned the right way up, no larger than a screen needs, and
 * saved again as JPEG. Drawing it afresh also leaves the phone's GPS position behind. The picture
 * itself is not changed.
 */

const LONG_SIDE = 2048;
/** The API refuses anything smaller (modules/inventory/jpeg.py). */
const MIN_SIDE = 480;
const MAX_BYTES = 5 * 1024 * 1024;
/** Larger originals than this risk running a cheap phone out of memory. */
const MAX_ORIGINAL = 25 * 1024 * 1024;

export const photoFormats = ['image/jpeg', 'image/png', 'image/webp'];

const toJpeg = (canvas: HTMLCanvasElement, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));

/** The photo as an uploadable JPEG, or null when it cannot be used. */
export async function preparePhoto(file: File): Promise<Blob | null> {
  if (!photoFormats.includes(file.type) || !file.size || file.size > MAX_ORIGINAL) return null;
  let picture: ImageBitmap;
  try {
    picture = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    return null;
  }
  try {
    const scale = Math.min(1, LONG_SIDE / Math.max(picture.width, picture.height));
    const width = Math.round(picture.width * scale);
    const height = Math.round(picture.height * scale);
    if (Math.min(width, height) < MIN_SIDE) return null;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) return null;
    context.drawImage(picture, 0, 0, width, height);
    const jpeg = await toJpeg(canvas, 0.84);
    return jpeg && jpeg.size <= MAX_BYTES ? jpeg : null;
  } finally {
    picture.close();
  }
}
