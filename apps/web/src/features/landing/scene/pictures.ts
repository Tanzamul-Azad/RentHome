import * as THREE from 'three';

/**
 * The street's photo scans and sky: CC0 files from Poly Haven, made light by
 * scripts/bake-street.mjs. They are decoded away from the main thread.
 */
async function loadPicture(name: string, imageOrientation: ImageOrientation) {
  const answer = await fetch(`/landing/street/${name}.webp`);
  if (!answer.ok) throw new Error(`The picture ${name} is missing.`);
  return createImageBitmap(await answer.blob(), {
    imageOrientation,
    colorSpaceConversion: 'none',
    premultiplyAlpha: 'none',
  });
}

const surfaces = ['white_stucco', 'plastered_wall', 'concrete_pavement', 'asphalt_04'] as const;
export type Surface = (typeof surfaces)[number];
/** A scan's colour and, on desktop, the relief that catches the light. */
export interface Scan {
  colour: THREE.Texture | null;
  relief: THREE.Texture | null;
}

export async function loadScans(light: boolean): Promise<Record<Surface, Scan>> {
  const load = async (name: string) => {
    const picture = await loadPicture(name, 'flipY').catch(() => null);
    if (!picture) return null; // The palette draws a plain surface instead.
    const texture = new THREE.Texture(picture);
    texture.flipY = false;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    return texture;
  };
  const entries = await Promise.all(
    surfaces.map(async (id) => {
      const [colour, relief] = await Promise.all([
        load(`${id}-colour`),
        light ? null : load(`${id}-relief`),
      ]);
      if (colour) colour.colorSpace = THREE.SRGBColorSpace;
      return [id, { colour, relief }] as const;
    }),
  );
  return Object.fromEntries(entries) as Record<Surface, Scan>;
}

const FACE = 256;
const LEVELS = 6;

/** The sky's reflections, worked out ahead of time, from sharp to fully soft. */
export async function loadSky() {
  const picture = await loadPicture('sky', 'from-image');
  const canvas = new OffscreenCanvas(picture.width, picture.height);
  const g = canvas.getContext('2d', { willReadFrequently: true });
  if (!g) throw new Error('This browser cannot read the sky.');
  g.drawImage(picture, 0, 0);
  // The file keeps bright and dark on a logarithmic scale.
  const steps = Uint16Array.from({ length: 256 }, (_, i) =>
    THREE.DataUtils.toHalfFloat((2 ** ((10 * i) / 255) - 1) / 16),
  );
  const opaque = THREE.DataUtils.toHalfFloat(1);
  // One row of six faces per level.
  const faces = Array.from({ length: 6 }, (_, face) => {
    let top = 0;
    const mipmaps = Array.from({ length: LEVELS }, (_, level) => {
      const size = FACE >> level;
      const bytes = g.getImageData(face * size, top, size, size).data;
      const data = new Uint16Array(bytes.length);
      for (let i = 0; i < bytes.length; i++) data[i] = i % 4 === 3 ? opaque : steps[bytes[i]!]!;
      top += size;
      return { data, width: size, height: size };
    });
    return { mipmaps, width: FACE, height: FACE };
  });
  // three takes ready-made levels in this class only. It also accepts plain colour, unlike its types.
  const format = THREE.RGBAFormat as unknown as THREE.CompressedPixelFormat;
  const sky = new THREE.CompressedCubeTexture(faces, format, THREE.HalfFloatType);
  sky.isPMREMTexture = true;
  sky.minFilter = THREE.LinearMipmapLinearFilter;
  sky.magFilter = THREE.LinearFilter;
  sky.needsUpdate = true;
  return sky;
}
