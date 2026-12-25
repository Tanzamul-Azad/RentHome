import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Batch, type Shapes } from './parts';
import type { Palette } from './palette';
import { seeded } from './story';
import { facade } from './surfaces';

/** Centre lines of the front road and the side lane. The camera sides stay open. */
const ROAD_Z = 5.6;
const LANE_X = 6.2;

export interface Street {
  group: THREE.Group;
  /** Neighbours and trees. They grow out of the ground as the main block assembles. */
  rising: THREE.Group[];
  /** Moves the traffic and the trees. `time` is in seconds. */
  move: (time: number) => void;
}

/** One corner plot in Rampura: road, lane, footpaths, neighbours, wires, trees and traffic. */
export async function buildStreet(
  shapes: Shapes,
  m: Palette,
  light: boolean,
  turn: () => Promise<void>,
): Promise<Street> {
  const group = new THREE.Group();
  const rising: THREE.Group[] = [];
  layGround(shapes, m, group);
  await turn();

  // x, z, width, depth, floors, colour
  const neighbours = [
    [-7.6, -0.4, 4.4, 4.8, 5, 0xd9b8a6],
    [11, -7.4, 4.6, 4.6, 6, 0xb9cdb9],
    [0.6, -7, 6.2, 4.2, 9, 0xdfdcd8],
    [-7.2, -7.4, 5, 4.4, 7, 0xbccad4],
    [-1.2, -21, 5, 4.6, 14, 0xd9dde4],
    [-14.2, -2.2, 4.6, 5, 4, 0xcbbdd3],
    [15.5, -13, 4.6, 5, 8, 0xd9c3b8],
    [-3.4, -14, 6, 5, 12, 0xc2ccd8],
    [9.5, -14.5, 5, 5, 10, 0xd2d7df],
    [-13, -13, 5, 5, 9, 0xd9c0b0],
    [22, -16, 4.4, 4.8, 7, 0xc9d3dc],
    [4.6, -27, 6, 5, 16, 0xcfd3dc],
    [-11.5, -25, 6, 5, 13, 0xd8dbe2],
    [16, -26, 6, 5, 15, 0xc8d0d4],
  ] as const;
  for (const [i, [x, z, w, d, floors, color]] of neighbours.entries()) {
    await turn();
    const house = neighbour(shapes, m, { w, d, floors, color, seed: 11 + i * 14, far: z < -12 });
    house.position.set(x, 0, z);
    group.add(house);
    rising.push(house);
  }

  const stall = teaStall(shapes, m);
  stall.position.set(-8.4, 0, ROAD_Z + 3.4);
  stall.rotation.y = Math.PI;
  group.add(stall);
  rising.push(stall);

  const crowns = [
    crown(5, light ? 60 : 110),
    crown(17, light ? 60 : 110),
    crown(31, light ? 60 : 110),
  ];
  const trees = (
    [
      [-4.7, 3.7, 1.15],
      [-10.4, 3.5, 1.3],
      [10.4, 3.6, 1.05],
      [-13.6, 8.2, 1.4],
      [-3.7, -3.5, 0.85],
      [4.3, -4.3, 0.95],
      [4.3, -9.7, 1.1],
      [8.4, -3, 0.95],
      [-11.4, -5.6, 1.2],
      [13, -3.2, 1.25],
      [8.5, -9.5, 1.1],
    ] as const
  ).map(([x, z, size], i) => {
    const plant = tree(shapes, m, crowns[i % 3]!, i);
    plant.group.position.set(x, 0, z);
    plant.group.scale.setScalar(size);
    group.add(plant.group);
    rising.push(plant.group);
    return plant.top;
  });
  // Low planting inside the boundary wall.
  for (const [i, [x, z]] of (
    [
      [-3.05, 1.9],
      [-3.05, 0.9],
      [-2.4, 2.3],
      [3.05, -1.2],
      [3.05, -0.3],
    ] as const
  ).entries()) {
    const bush = foliage(m, crowns[i % 3]!);
    bush.position.set(x, -0.28, z);
    bush.scale.setScalar(0.42);
    bush.rotation.y = i * 1.9;
    group.add(bush);
  }
  await turn();

  poles(shapes, m).into(group);
  const rickshaw = buildRickshaw(shapes, m);
  const cng = buildCng(shapes, m);
  group.add(rickshaw.group, cng.group);

  return {
    group,
    rising,
    move: (time) => {
      const [far, near] = [((time * 1.7 + 8.5) % 44) - 22, 22 - ((time * 0.7 + 12) % 44)];
      cng.group.position.set(far, 0.004 * Math.sin(time * 21), ROAD_Z - 0.72);
      rickshaw.group.position.set(near, 0, ROAD_Z + 0.75);
      for (const wheel of cng.wheels) wheel.rotation.z = -far / 0.17;
      for (const wheel of rickshaw.wheels) wheel.rotation.z = near / 0.2;
      trees.forEach((top, i) => {
        top.rotation.z = 0.012 * Math.sin(time * 0.9 + i * 1.7);
        top.rotation.x = 0.009 * Math.sin(time * 0.7 + i * 2.3);
      });
    },
  };
}

function layGround({ box, rod }: Shapes, m: Palette, group: THREE.Group) {
  const flat = (
    material: THREE.Material,
    w: number,
    d: number,
    at: readonly [number, number, number],
  ) => {
    const geometry = new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2);
    const [position, uv] = [geometry.getAttribute('position'), geometry.getAttribute('uv')];
    for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i), position.getZ(i));
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...at);
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  const laneLength = 54.1;
  const laneZ = (ROAD_Z - 1.5 - 50) / 2;
  flat(m.ground, 160, 160, [0, 0, 0]);
  flat(m.asphalt, 160, 3, [0, 0.004, ROAD_Z]);
  flat(m.asphalt, 2.4, laneLength, [LANE_X, 0.005, laneZ]);

  const kerbs = new Batch();
  const path = (w: number, d: number, x: number, z: number) =>
    kerbs.put(m.paving, box(w, 0.09, d, 0.02), [x, 0.045, z]);
  path(85, 1.1, -80 + 85 / 2, ROAD_Z - 2.05);
  path(72.6, 1.1, 7.4 + 72.6 / 2, ROAD_Z - 2.05);
  path(160, 1.4, 0, ROAD_Z + 2.2);
  path(1.2, laneLength, LANE_X - 1.8, laneZ);
  path(1, laneLength, LANE_X + 1.7, laneZ);
  // Drain covers along the footpath, and worn lane marks.
  for (let i = -5; i < 6; i++)
    kerbs.put(m.concrete, box(0.62, 0.014, 0.36, 0.004), [i * 2.6 - 0.9, 0.094, ROAD_Z - 2.05]);
  for (let i = 0; i < 24; i++)
    kerbs.put(m.enamel, box(0.7, 0.002, 0.065, 0), [-24 + i * 2, 0.009, ROAD_Z]);
  for (const [x, z] of [
    [-3.1, ROAD_Z - 0.4],
    [LANE_X + 0.2, -1.4],
  ] as const)
    kerbs.put(m.steel, rod(0.24, 0.006, 24), [x, 0.009, z]);
  kerbs.into(group);
}

interface House {
  w: number;
  d: number;
  floors: number;
  color: number;
  seed: number;
  /** Deep in the haze: only the silhouette and the slab lines are worth drawing. */
  far: boolean;
}

/** A painted concrete block with slab edges, sunshades, balconies and a roof. */
function neighbour(shapes: Shapes, m: Palette, { w, d, floors, color, seed, far }: House) {
  const { box, rod } = shapes;
  const group = new THREE.Group();
  const random = seeded(seed);
  const wallMap = facade(color, seed);
  const paint = m.plain(color, 0.95);
  const painted = (length: number) => {
    const map = wallMap.clone();
    map.repeat.set(Math.max(1, Math.round(length / 1.3)) / 4 / length, 1 / 4);
    map.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map, roughness: 0.95 });
  };
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, floors, d), [
    painted(d),
    painted(d),
    paint,
    paint,
    painted(w),
    painted(w),
  ]);
  const uv = body.geometry.getAttribute('uv');
  // Six faces of four corners: scale each face to its real size.
  [d, d, w, w, w, w].forEach((length, face) => {
    for (let i = face * 4; i < face * 4 + 4; i++)
      uv.setXY(i, uv.getX(i) * length, uv.getY(i) * floors);
  });
  body.position.y = floors / 2;
  body.castShadow = body.receiveShadow = true;
  group.add(body);

  const batch = new Batch();
  for (let f = 1; f <= floors; f++) batch.put(paint, box(w + 0.12, 0.07, d + 0.12, 0), [0, f, 0]);
  if (!far) {
    const faces = [
      {
        length: w,
        at: (along: number, y: number, out: number) => [along, y, d / 2 + out],
        turn: 0,
      },
      {
        length: d,
        at: (along: number, y: number, out: number) => [w / 2 + out, y, -along],
        turn: Math.PI / 2,
      },
    ] as const;
    for (const { length, at, turn } of faces) {
      const columns = Math.max(1, Math.round(length / 1.3));
      const pitch = length / columns;
      const balcony = Math.floor(random() * columns);
      for (let f = 0; f < floors; f++)
        for (let c = 0; c < columns; c++) {
          const along = (c + 0.5) * pitch - length / 2;
          const spot = (y: number, out: number) =>
            at(along, y, out) as unknown as readonly [number, number, number];
          batch.put(paint, box(pitch * 0.68, 0.04, 0.2, 0), spot(f + 0.76, 0.1), [0, turn, 0]);
          if (c === balcony && f) {
            batch.put(paint, box(pitch * 0.86, 0.05, 0.4, 0), spot(f + 0.08, 0.2), [0, turn, 0]);
            batch.put(m.trim, box(pitch * 0.86, 0.26, 0.04, 0), spot(f + 0.22, 0.39), [0, turn, 0]);
          } else if (random() < 0.16)
            batch.put(m.enamel, box(0.3, 0.2, 0.14, 0), spot(f + 0.14, 0.08), [0, turn, 0]);
        }
    }
  }
  const top = floors + 0.035;
  for (const side of [-1, 1]) {
    batch.put(paint, box(w + 0.12, 0.3, 0.07, 0), [0, top + 0.15, side * (d / 2 + 0.025)]);
    batch.put(paint, box(0.07, 0.3, d + 0.12, 0), [side * (w / 2 + 0.025), top + 0.15, 0]);
  }
  batch.put(paint, box(1.2, 0.85, 1.1, 0), [-w / 2 + 0.95, top + 0.42, -d / 2 + 0.9]);
  batch.put(paint, box(1.36, 0.06, 1.26, 0), [-w / 2 + 0.95, top + 0.88, -d / 2 + 0.9]);
  for (let k = 0; k < 2; k++)
    batch.put(m.tank, rod(0.24, 0.5, 18), [w / 2 - 0.5 - k * 0.6, top + 0.25, -d / 2 + 0.6]);
  batch.into(group);
  return group;
}

/** A tong: the roadside stall for tea and biscuits. */
function teaStall({ box, rod }: Shapes, m: Palette) {
  const group = new THREE.Group();
  const batch = new Batch();
  batch.put(m.walnut, box(1.7, 0.42, 0.7), [0, 0.3, 0]);
  batch.put(m.oak, box(1.86, 0.04, 0.86, 0.008), [0, 0.53, 0.02]);
  for (const x of [-0.82, 0.82])
    for (const [z, h] of [
      [-0.32, 1.42],
      [0.36, 1.2],
    ] as const)
      batch.put(m.walnut, box(0.05, h, 0.05, 0.006), [x, h / 2, z]);
  batch.put(m.shutter, box(2.1, 0.03, 1.3, 0.006), [0, 1.34, 0.14], [0.2, 0, 0]);
  for (let i = 0; i < 14; i++)
    batch.put(m.shutter, box(0.03, 0.02, 1.3, 0), [i * 0.15 - 0.98, 1.36, 0.14], [0.2, 0, 0]);
  batch.put(m.walnut, box(1.6, 0.03, 0.2, 0), [0, 0.86, -0.24]);
  [m.maroon, m.sand, m.sage, m.enamel, m.sand, m.maroon, m.navy].forEach((tin, i) =>
    batch.put(tin, rod(0.07, 0.17, 14), [i * 0.22 - 0.66, 0.96, -0.24]),
  );
  batch.put(m.aluminium, rod(0.1, 0.16, 18, 0.07), [0.42, 0.63, 0.08]);
  batch.put(m.lamp, new THREE.SphereGeometry(0.04, 12, 10), [0, 1.1, 0.12]);
  batch.put(m.oak, box(1.3, 0.04, 0.22, 0.008), [0, 0.3, 0.86]);
  for (const x of [-0.55, 0.55]) batch.put(m.walnut, box(0.05, 0.28, 0.18, 0), [x, 0.14, 0.86]);
  batch.into(group);
  return group;
}

/** Leaf sprays around a few boughs. Normals point out of the crown, so it shades as one mass. */
function crown(seed: number, count: number) {
  const random = seeded(seed);
  const boughs = Array.from({ length: 6 }, (_, i) => {
    const angle = i * 1.05 + random();
    const reach = i ? 0.28 + random() * 0.16 : 0;
    return new THREE.Vector3(
      Math.cos(angle) * reach,
      1.5 + random() * 0.55,
      Math.sin(angle) * reach,
    );
  });
  const centre = new THREE.Vector3(0, 1.5, 0);
  const [out, point, turn] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Euler()];
  let size = 0;
  const sprays = Array.from({ length: count * 2 }, (_, k) => {
    // Each spray is drawn twice, front and back, with one normal: a flipped one would turn it black.
    if (k % 2 === 0) {
      out.set(random() - 0.5, random() - 0.42, random() - 0.5).normalize();
      point.copy(boughs[(k / 2) % boughs.length]!).addScaledVector(out, 0.16 + random() * 0.24);
      size = 0.42 + random() * 0.26;
      turn.set(random() * 3, random() * 3, random() * 3);
    }
    const spray = new THREE.PlaneGeometry(size, size).toNonIndexed();
    if (k % 2) spray.rotateY(Math.PI);
    spray
      .applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(turn))
      .translate(point.x, point.y, point.z);
    const normal = spray.getAttribute('normal');
    out.copy(point).sub(centre).normalize();
    for (let i = 0; i < normal.count; i++) normal.setXYZ(i, out.x, out.y, out.z);
    return spray;
  });
  const joined = mergeGeometries(sprays);
  for (const spray of sprays) spray.dispose();
  return joined;
}

function foliage(m: Palette, shape: THREE.BufferGeometry) {
  const mesh = new THREE.Mesh(shape, m.leaf);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.customDepthMaterial = m.leafShadow;
  // Ambient occlusion reads whole cards, not leaves, so it leaves foliage out.
  mesh.userData.foliage = true;
  return mesh;
}

function tree({ rod }: Shapes, m: Palette, shape: THREE.BufferGeometry, index: number) {
  const group = new THREE.Group();
  const top = new THREE.Group();
  const batch = new Batch().put(m.bark, rod(0.085, 1.3, 9, 0.045), [0, 0.65, 0]);
  for (let i = 0; i < 4; i++) {
    const angle = i * 1.6 + index;
    batch.put(
      m.bark,
      rod(0.034, 0.62, 6, 0.014),
      [Math.cos(angle) * 0.13, 1.4, Math.sin(angle) * 0.13],
      [Math.sin(angle) * 0.5, 0, -Math.cos(angle) * 0.5],
    );
  }
  batch.into(group);
  top.add(foliage(m, shape));
  top.rotation.y = index * 1.7;
  group.add(top);
  return { group, top };
}

/** Concrete poles with street lamps, and the wires that hang over every road in the city. */
function poles({ box, rod, wire }: Shapes, m: Palette) {
  const batch = new Batch();
  const z = ROAD_Z - 1.7;
  const spots = [-17.5, -7.4, 3.6, 14.5];
  for (const x of spots) {
    batch.put(m.concrete, rod(0.075, 3.7, 12, 0.05), [x, 1.85, z]);
    batch.put(m.steel, box(0.05, 0.05, 0.7, 0), [x, 3.4, z]);
    batch.put(m.steel, box(0.04, 0.04, 0.5, 0), [x, 3.1, z]);
    for (const [y, reach] of [
      [3.46, 0.3],
      [3.46, 0],
      [3.46, -0.3],
      [3.15, 0.2],
      [3.15, -0.2],
    ] as const)
      batch.put(m.enamel, rod(0.018, 0.06, 8), [x, y, z + reach]);
    batch.put(m.steel, rod(0.02, 0.86, 8), [x, 2.78, z + 0.4], [1.25, 0, 0]);
    batch.put(m.steel, box(0.13, 0.05, 0.28, 0.012), [x, 2.91, z + 0.84]);
    batch.put(m.lamp, box(0.1, 0.014, 0.22, 0), [x, 2.88, z + 0.84]);
  }
  batch.put(m.tank, rod(0.15, 0.42, 20), [3.6 - 0.24, 2.62, z]);
  batch.put(m.steel, box(0.3, 0.03, 0.34, 0), [3.6 - 0.2, 2.4, z]);
  for (let i = 1; i < spots.length; i++) {
    const [from, to] = [spots[i - 1]!, spots[i]!];
    for (const [k, [y, reach]] of (
      [
        [3.49, 0.3],
        [3.49, 0],
        [3.49, -0.3],
        [3.18, 0.2],
        [3.18, -0.2],
      ] as const
    ).entries())
      batch.put(m.steel, wire([from, y, z + reach], [to, y, z + reach], 0.14 + k * 0.045, 0.006));
  }
  // The service cable that drops to the block.
  batch.put(m.steel, wire([3.6, 3.18, z - 0.2], [2.66, 3.05, 1.7], 0.16, 0.008));
  return batch;
}

/** A contact shadow that travels with the vehicle, so its edge never steps behind it. */
function contact(m: Palette, length: number, width: number) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(length, width), m.contact);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(-0.06, 0.011, -0.05);
  mesh.renderOrder = 1;
  return mesh;
}

function wheels(
  parent: THREE.Group,
  batch: () => Batch,
  spots: readonly (readonly [number, number, number])[],
) {
  return spots.map((spot) => {
    const wheel = new THREE.Group();
    wheel.position.set(...spot);
    batch().into(wheel, false);
    parent.add(wheel);
    return wheel;
  });
}

function buildRickshaw({ box, rod }: Shapes, m: Palette) {
  const group = new THREE.Group();
  const batch = new Batch();
  batch.put(m.maroon, box(0.44, 0.1, 0.5, 0.03), [-0.34, 0.45, 0]);
  batch.put(m.hood, box(0.06, 0.32, 0.5, 0.02), [-0.57, 0.6, 0], [0, 0, 0.16]);
  batch.put(m.hood, box(0.3, 0.2, 0.52, 0.02), [-0.42, 0.32, 0]);
  // The folding hood: half a barrel over the seat.
  const cover = new THREE.CylinderGeometry(0.34, 0.34, 0.52, 20, 1, true, -0.35, 2.3);
  batch.put(m.hood, cover, [-0.38, 0.72, 0], [Math.PI / 2, 0, 0]);
  for (const angle of [0.15, 0.85, 1.55])
    batch.put(
      m.brass,
      new THREE.TorusGeometry(0.345, 0.008, 6, 4, 0.05),
      [-0.38, 0.72, 0],
      [0, 0, angle],
    );
  for (const z of [-0.25, 0.25])
    batch.put(m.steel, rod(0.012, 0.5, 6), [-0.36, 0.72, z], [0, 0, 0.5]);
  batch.put(m.steel, rod(0.014, 0.86, 8), [0.14, 0.36, 0], [0, 0, Math.PI / 2 - 0.08]);
  batch.put(m.steel, rod(0.014, 0.46, 8), [0.2, 0.52, 0], [0, 0, 0.12]);
  batch.put(m.steel, rod(0.014, 0.6, 8), [0.52, 0.5, 0], [0, 0, 0.24]);
  batch.put(m.steel, rod(0.011, 0.4, 8), [0.44, 0.8, 0], [Math.PI / 2, 0, 0]);
  batch.put(m.walnut, box(0.16, 0.04, 0.1, 0.012), [0.17, 0.76, 0]);
  // The puller leans over the handlebar.
  batch.put(m.navy, new THREE.CapsuleGeometry(0.075, 0.2, 4, 12), [0.24, 0.96, 0], [0, 0, -0.42]);
  batch.put(m.skin, new THREE.SphereGeometry(0.058, 16, 12), [0.34, 1.17, 0]);
  batch.put(
    m.sand,
    new THREE.SphereGeometry(0.062, 14, 8, 0, Math.PI * 2, 0, 1.3),
    [0.335, 1.182, 0],
  );
  for (const z of [-0.09, 0.09]) {
    batch.put(m.skin, rod(0.017, 0.28, 8), [0.36, 0.9, z * 1.3], [0, 0, 0.95]);
    batch.put(m.sage, rod(0.036, 0.28, 8, 0.045), [0.25, 0.7, z * 0.7], [0, 0, 1.1]);
    batch.put(m.skin, rod(0.022, 0.3, 8), [0.31, 0.46, z * 0.7], [0, 0, z > 0 ? 0.12 : -0.1]);
  }
  batch.into(group, false);
  const turning = wheels(group, () => {
    const wheel = new Batch()
      .put(m.rubber, new THREE.TorusGeometry(0.2, 0.014, 8, 32))
      .put(m.aluminium, new THREE.TorusGeometry(0.183, 0.007, 6, 32))
      .put(m.steel, rod(0.018, 0.06, 10), [0, 0, 0], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 9; i++)
      wheel.put(m.aluminium, rod(0.0025, 0.37, 4), [0, 0, 0], [0, 0, (i * Math.PI) / 9]);
    return wheel;
  }, [
    [-0.36, 0.21, -0.3],
    [-0.36, 0.21, 0.3],
    [0.55, 0.21, 0],
  ]);
  group.add(contact(m, 1.7, 0.95));
  // It rides the far side of the road, the other way.
  group.rotation.y = Math.PI;
  return { group, wheels: turning };
}

function buildCng({ box, rod, profile }: Shapes, m: Palette) {
  const group = new THREE.Group();
  const batch = new Batch();
  batch.put(
    m.cng,
    profile(
      [
        [-0.6, 0.16],
        [0.36, 0.16],
        [0.6, 0.3],
        [0.62, 0.42],
        [0.5, 0.62],
        [0.42, 0.62],
        [0.36, 0.34],
        [-0.02, 0.34],
        [-0.06, 0.56],
        [-0.6, 0.56],
      ],
      0.74,
      0.03,
    ),
  );
  const roof = profile(
    [
      [-0.62, 0.9],
      [0.44, 0.92],
      [0.4, 1.0],
      [0.2, 1.05],
      [-0.5, 1.03],
      [-0.62, 0.98],
    ],
    0.76,
    0.03,
  );
  batch.put(m.tank, roof);
  batch.put(m.tank, box(0.03, 0.4, 0.7, 0.008), [-0.6, 0.74, 0]);
  batch.put(m.clearGlass, box(0.012, 0.34, 0.6, 0), [0.45, 0.77, 0], [0, 0, 0.18]);
  for (const z of [-0.35, 0.35]) {
    batch.put(m.steel, rod(0.014, 0.36, 8), [0.45, 0.76, z], [0, 0, 0.18]);
    batch.put(m.steel, rod(0.014, 0.36, 8), [-0.06, 0.74, z]);
    // The passenger cage every CNG in the city carries.
    for (let i = 0; i < 6; i++)
      batch.put(m.steel, rod(0.006, 0.36, 5), [-0.52 + i * 0.085, 0.73, z]);
    for (const y of [0.66, 0.8]) batch.put(m.steel, box(0.5, 0.01, 0.01, 0), [-0.31, y, z]);
    batch.put(m.lamp, new THREE.SphereGeometry(0.045, 14, 10), [0.57, 0.48, z * 0.7]);
    batch.put(m.maroon, box(0.02, 0.07, 0.09, 0), [-0.62, 0.42, z * 0.8]);
  }
  batch.put(m.sage, new THREE.CapsuleGeometry(0.09, 0.18, 4, 12), [0.12, 0.6, 0]);
  batch.put(m.skin, new THREE.SphereGeometry(0.062, 16, 12), [0.13, 0.82, 0]);
  batch.into(group, false);
  const turning = wheels(group, () => {
    const wheel = new Batch()
      .put(m.rubber, rod(0.16, 0.09, 22), [0, 0, 0], [Math.PI / 2, 0, 0])
      .put(m.aluminium, rod(0.085, 0.095, 16), [0, 0, 0], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 3; i++)
      wheel.put(m.steel, box(0.15, 0.02, 0.1, 0), [0, 0, 0], [0, 0, (i * Math.PI) / 3]);
    return wheel;
  }, [
    [-0.38, 0.16, -0.34],
    [-0.38, 0.16, 0.34],
    [0.46, 0.16, 0],
  ]);
  group.add(contact(m, 1.7, 1.15));
  return { group, wheels: turning };
}
