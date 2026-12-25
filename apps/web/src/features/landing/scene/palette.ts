import * as THREE from 'three';
import { loadScans, type Surface } from './pictures';
import {
  brick,
  contactShadow,
  floorTiles,
  leaves,
  plainSurface,
  rainMarks,
  rickshawArt,
  toLetBoard,
  wallCalendar,
  windowRooms,
} from './surfaces';

/** The materials of the street. `turn` lets the page move between two pieces of the work. */
export async function createPalette(
  renderer: THREE.WebGLRenderer,
  light: boolean,
  turn: () => Promise<void>,
) {
  const scans = await loadScans(light);
  const sharpness = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  await turn();

  /** The same picture at another size. Copies share its place on the graphics card. */
  const tiled = (texture: THREE.Texture, repeat: number) => {
    const copy = texture.clone();
    copy.repeat.set(repeat, repeat);
    copy.anisotropy = sharpness;
    return copy;
  };
  /** A scanned surface tinted to one colour. `lift` evens out how dark the scan itself is. */
  const scan = (id: Surface, color: number, lift: number, repeat: number, roughness = 0.92) => {
    const { colour, relief } = scans[id];
    return new THREE.MeshStandardMaterial({
      color: new THREE.Color(color).multiplyScalar(lift),
      roughness,
      map: tiled(colour ?? plainSurface(id), repeat),
      ...(relief
        ? { normalMap: tiled(relief, repeat), normalScale: new THREE.Vector2(0.6, 0.6) }
        : {}),
    });
  };
  const plain = (color: number, roughness = 0.8, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });

  const rooms = windowRooms();
  const [clay, courses] = [brick(), brick(true)];
  for (const map of [clay, courses]) map.repeat.set(2, 2);
  courses.colorSpace = THREE.NoColorSpace;
  const pane = light
    ? new THREE.MeshStandardMaterial({ map: rooms, roughness: 0.16 })
    : new THREE.MeshPhysicalMaterial({
        map: rooms,
        roughness: 0.6,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
      });
  const tiles = floorTiles();
  tiles.repeat.set(1.7, 1.7);
  const cloth = plainSurface('cloth');
  const oak = plainSurface('wood');
  const woven = (color: number) =>
    new THREE.MeshStandardMaterial({
      color,
      map: cloth,
      roughness: 0.9,
      side: THREE.DoubleSide,
    });
  const timber = (color: number) =>
    new THREE.MeshStandardMaterial({ color, map: oak, roughness: 0.55 });
  const foliage = leaves();
  await turn();

  return {
    plain,
    stucco: scan('white_stucco', 0xf1eeea, 1.28, 0.55),
    concrete: scan('white_stucco', 0xcfd0d2, 1.2, 0.4),
    boundary: scan('white_stucco', 0xdad6d2, 1.25, 0.55),
    terracotta: scan('white_stucco', 0x9c6a58, 1.25, 0.55),
    ground: scan('plastered_wall', 0xd3d7de, 1.7, 1 / 3),
    paving: scan('concrete_pavement', 0xdfe3e9, 2.1, 0.5),
    asphalt: scan('asphalt_04', 0xaeb2b8, 1.6, 0.25, 0.95),
    brick: new THREE.MeshStandardMaterial({
      map: clay,
      roughness: 0.92,
      ...(light ? {} : { bumpMap: courses, bumpScale: 1.4 }),
    }),
    trim: plain(0xb3b0b0, 0.84),
    aluminium: plain(0xc9ced3, 0.38, 0.55),
    steel: plain(0x2f3743, 0.5, 0.35),
    tank: plain(0x23272d, 0.5),
    shutter: plain(0x56655f, 0.8),
    enamel: plain(0xe3e6e8, 0.45),
    pot: plain(0xa9603f, 0.9),
    leafDark: plain(0x47693f, 0.85),
    leafLight: plain(0x6b8a4c, 0.85),
    bark: plain(0x6f5746, 1),
    car: new THREE.MeshPhysicalMaterial({ color: 0xeeeeec, roughness: 0.32, clearcoat: 1 }),
    cng: new THREE.MeshPhysicalMaterial({ color: 0x2f7a50, roughness: 0.42, clearcoat: 0.6 }),
    rubber: plain(0x1d1f23, 0.9),
    skin: plain(0x8d6248, 0.8),
    hood: new THREE.MeshStandardMaterial({
      map: rickshawArt(),
      roughness: 0.6,
      side: THREE.DoubleSide,
    }),
    solar: plain(0x1b2a44, 0.22, 0.3),
    lamp: new THREE.MeshStandardMaterial({
      color: 0xfff1d6,
      emissive: 0xffc77a,
      emissiveIntensity: 0,
    }),
    board: new THREE.MeshStandardMaterial({ map: toLetBoard(), roughness: 0.7 }),
    calendar: new THREE.MeshStandardMaterial({ map: wallCalendar(), roughness: 0.8 }),
    rain: new THREE.MeshStandardMaterial({
      map: rainMarks(),
      transparent: true,
      depthWrite: false,
      roughness: 1,
    }),
    contact: new THREE.MeshBasicMaterial({
      map: contactShadow(),
      transparent: true,
      depthWrite: false,
    }),
    pane,
    /** A lit pane for a free flat. Each has its own glow. */
    freePane: () => {
      const lit = pane.clone();
      lit.emissiveMap = rooms;
      lit.emissive.set(0);
      return lit;
    },
    clearGlass: new THREE.MeshStandardMaterial({
      color: 0xdfe9ee,
      transparent: true,
      opacity: 0.22,
      roughness: 0.05,
      depthWrite: false,
    }),
    roomWall: plain(0xf1e4d2, 0.92),
    tiles: new THREE.MeshStandardMaterial({ map: tiles, roughness: 0.24 }),
    oak: timber(0xb07a4c),
    walnut: timber(0x6d412a),
    cotton: woven(0xf7efe2),
    sage: woven(0x5f8080),
    maroon: woven(0x8c3a35),
    sand: woven(0xe8d2a6),
    navy: woven(0x2b3f58),
    brass: plain(0xb08a45, 0.34, 0.5),
    leaf: new THREE.MeshStandardMaterial({
      map: foliage,
      alphaTest: 0.42,
      alphaToCoverage: true,
      roughness: 0.85,
    }),
    leafShadow: new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: foliage,
      alphaTest: 0.42,
    }),
  };
}
export type Palette = Awaited<ReturnType<typeof createPalette>>;
