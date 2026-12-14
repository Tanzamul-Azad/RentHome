import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** A deterministic base layer while the photo scans load, also usable offline. */
export function surface(kind: string) {
  const c = document.createElement('canvas');
  const n = (c.width = c.height = 256);
  const ctx = c.getContext('2d')!;
  const pixels = ctx.createImageData(n, n);
  let seed = 174;
  const noise = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
  const timber = kind === 'wood';
  const road = kind === 'asphalt_04';
  const cloth = kind === 'cloth';
  const grey = road
    ? 99
    : timber || cloth
      ? 230
      : kind === 'concrete_pavement'
        ? 167
        : kind === 'plastered_wall'
          ? 182
          : 216;
  for (let y = 0; y < n; y++) {
    const grain = timber ? noise() * 19 : 0;
    for (let x = 0; x < n; x++) {
      const offset = (n * y + x) * 4;
      const knot = timber
        ? 7 * Math.sin(y * 0.68 + 1.6 * Math.sin(x * 0.049) + 0.4 * Math.cos(y * 0.245))
        : 0;
      const weave = cloth ? ((x % 2) + (y % 2)) * 6 - 7 : 0;
      const v = grey + grain + knot + weave + noise() * (road ? 58 : 21);
      pixels.data[offset] = pixels.data[offset + 1] = pixels.data[offset + 2] = v;
      pixels.data[offset + 3] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Merge only rigid parts in the same local space. Leave the hinge, floors and lit panes independent. */
export function batchArchitecture(root: THREE.Object3D, moving: Set<THREE.Object3D>) {
  const groups: THREE.Group[] = [];
  root.traverse((node) => {
    if (node instanceof THREE.Group) groups.push(node);
  });
  for (const parent of groups) {
    const byMaterial = new Map<THREE.Material, THREE.Mesh[]>();
    for (const mesh of parent.children) {
      if (
        !(mesh instanceof THREE.Mesh) ||
        mesh instanceof THREE.InstancedMesh ||
        Array.isArray(mesh.material) ||
        moving.has(mesh) ||
        mesh.customDepthMaterial ||
        !mesh.castShadow
      )
        continue;
      const list = byMaterial.get(mesh.material) ?? [];
      list.push(mesh);
      byMaterial.set(mesh.material, list);
    }
    for (const [material, parts] of byMaterial) {
      if (parts.length < 2) continue;
      const geometries = parts.map((part) => {
        part.updateMatrix();
        const geo = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone();
        return geo.applyMatrix4(part.matrix);
      });
      const merged = mergeGeometries(geometries);
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = mesh.receiveShadow = true;
      parent.remove(...parts);
      parent.add(mesh);
      parts.forEach((p) => p.geometry.dispose());
      geometries.forEach((g) => g.dispose());
    }
  }
}

/** Room coordinates start at the rear left corner, on the finished floor. */
export function furnishRoom(parent: THREE.Group, x: number, y: number, z: number) {
  const room = new THREE.Group();
  parent.add(room);
  room.position.set(x, y, z);
  const oak = surface('wood'),
    cloth = surface('cloth');
  const finish = (color: number, map: THREE.Texture | null = null, roughness = 0.82) =>
    new THREE.MeshStandardMaterial({ color, map, roughness });
  const wood = finish(0xba8455, oak, 0.58),
    dark = finish(0x77472b, oak, 0.6);
  const cotton = finish(0xfff8ed, cloth),
    sage = finish(0x688888, cloth);
  const rug = finish(0x9d4936, cloth),
    paper = finish(0xf3dfb7),
    navy = finish(0x243545),
    brass = finish(0xb68e46, null, 0.34);
  const piece = (
    material: THREE.Material,
    w: number,
    h: number,
    d: number,
    a: number,
    b: number,
    c: number,
    r = 0,
  ) => {
    const geometry = r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Mesh(geometry, material);
    m.position.set(a, b, c);
    m.castShadow = m.receiveShadow = true;
    room.add(m);
    return m;
  };
  // Floor planks with thin joints and a skirting board around the rear wall.
  for (let i = 0; i < 13; i++) piece(wood, 1.67, 0.012, 0.128, 0.92, 0.006, 0.088 + i * 0.128);
  piece(dark, 1.66, 0.053, 0.018, 0.91, 0.036, 0.033);
  piece(dark, 0.015, 0.055, 1.66, 1.75, 0.036, 0.86);
  piece(rug, 0.84, 0.011, 0.72, 1.11, 0.019, 1.19);
  for (const edge of [-1, 1]) {
    for (const offset of [0.29, 0.318])
      piece(paper, 0.82, 0.002, 0.009, 1.11, 0.025, 1.19 + edge * offset);
    for (let i = 0; i < 23; i++)
      piece(cotton, 0.014, 0.004, 0.042, 0.72 + i * 0.035, 0.016, 1.19 + 0.376 * edge);
  }
  // Timber bed, turned-down duvet with a slightly uneven edge and two soft cushions.
  for (const a of [0.18, 0.66])
    for (const c of [0.16, 1.07]) piece(dark, 0.05, 0.1, 0.05, a, 0.062, c);
  piece(dark, 0.63, 0.11, 1.08, 0.42, 0.145, 0.615, 0.012);
  piece(wood, 0.65, 0.45, 0.05, 0.42, 0.235, 0.068, 0.022);
  piece(cotton, 0.62, 0.094, 1.04, 0.42, 0.235, 0.625, 0.035);
  piece(cotton, 0.49, 0.104, 0.215, 0.416, 0.32, 0.2, 0.05).rotation.x = 0.22;
  piece(sage, 0.235, 0.18, 0.095, 0.28, 0.35, 0.28, 0.042).rotation.set(-0.36, 0.1, 0.12);
  const quilt = piece(sage, 0.67, 0.078, 0.76, 0.42, 0.285, 0.79, 0.034);
  const pos = quilt.geometry.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const a = pos.getX(i),
      c = pos.getZ(i);
    pos.setY(
      i,
      pos.getY(i) + 0.005 * Math.sin(a * 39 + c * 7) - 0.064 * Math.pow(Math.abs(a) / 0.335, 9),
    );
  }
  quilt.geometry.computeVertexNormals();
  piece(cotton, 0.65, 0.043, 0.112, 0.42, 0.321, 0.448, 0.02);
  piece(paper, 0.566, 0.006, 0.013, 0.42, 0.332, 1.047);
  // Open book, slatted chair and shelf, scaled to the desk.
  const desk = 1.4;
  for (const a of [1.14, 1.66])
    for (const c of [0.108, 0.378]) piece(dark, 0.027, 0.352, 0.027, a, 0.189, c);
  piece(wood, 0.62, 0.041, 0.38, desk, 0.384, 0.24, 0.009);
  piece(dark, 0.25, 0.088, 0.26, 1.565, 0.319, 0.271);
  piece(brass, 0.043, 0.008, 0.009, 1.565, 0.317, 0.406);
  for (const a of [1.225, 1.434])
    for (const c of [0.48, 0.676]) piece(dark, 0.02, 0.225, 0.02, a, 0.124, c);
  piece(wood, 0.25, 0.03, 0.24, 1.33, 0.239, 0.58, 0.012);
  for (const a of [1.224, 1.33, 1.436])
    piece(dark, 0.017, 0.224, 0.019, a, 0.359, 0.69).rotation.x = 0.12;
  piece(wood, 0.254, 0.069, 0.025, 1.33, 0.465, 0.704, 0.009);
  for (const side of [-1, 1])
    piece(cotton, 0.095, 0.009, 0.14, 1.33 + 0.047 * side, 0.415, 0.276).rotation.z = side * 0.06;
  piece(wood, 0.47, 0.024, 0.142, 1.235, 0.693, 0.1);
  const books = [navy, paper, rug, dark, sage, cotton];
  books.forEach((m, i) =>
    piece(
      m,
      0.031,
      0.128 + (i % 3) * 0.024,
      0.086,
      1.03 + 0.034 * i,
      0.77 + (i % 3) * 0.012,
      0.105,
    ),
  );
  // A small framed river print. All artwork is geometry inside the illustrative room.
  piece(dark, 0.36, 0.303, 0.021, 0.49, 0.693, 0.037);
  piece(cotton, 0.335, 0.277, 0.006, 0.49, 0.693, 0.051);
  piece(paper, 0.268, 0.209, 0.005, 0.49, 0.693, 0.056);
  piece(sage, 0.268, 0.092, 0.004, 0.49, 0.635, 0.06);
  const sun = new THREE.Mesh(new THREE.CircleGeometry(0.043, 24), rug);
  sun.position.set(0.54, 0.726, 0.063);
  room.add(sun);
  piece(cotton, 0.064, 0.004, 0.003, 0.54, 0.651, 0.064);
  piece(cotton, 0.039, 0.005, 0.003, 0.53, 0.634, 0.064);
  // Reading light, with a small pool of warm light on the tabletop.
  piece(brass, 0.1, 0.014, 0.084, 1.6, 0.412, 0.17, 0.006);
  piece(brass, 0.012, 0.202, 0.012, 1.6, 0.515, 0.17);
  const shade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.046, 0.085, 0.1, 24),
    new THREE.MeshStandardMaterial({ color: 0xffebb8, emissive: 0xffb55d, emissiveIntensity: 0.7 }),
  );
  shade.position.set(1.6, 0.607, 0.17);
  room.add(shade);
  const light = new THREE.PointLight(0xffb871, 0, 0.88);
  light.position.set(1.6, 0.544, 0.2);
  room.add(light);
  // Linen folds at the window reveal, with a narrow rail.
  piece(brass, 0.027, 0.027, 1.47, 0.127, 0.932, 0.855);
  for (let i = 0; i < 10; i++) {
    const curtain = piece(
      i % 2 ? cotton : paper,
      0.055,
      0.865,
      0.073,
      0.132 + 0.017 * Math.sin(i * 2.4),
      0.49,
      1.53 - i * 0.055,
      0.022,
    );
    curtain.rotation.z = 0.03 * Math.sin(i);
  }
  return light;
}
