import * as THREE from 'three';
import { Batch, type Shapes, type Template } from './parts';
import type { Palette } from './palette';
import { furnishRoom, type Room } from './room';
import { PANE_CELLS } from './surfaces';

/** The six-storey block, in model units (one unit is about 2.7 m). */
export const BLOCK = {
  width: 5.2,
  depth: 3.8,
  floor: 1.12,
  floors: 6,
  parking: 1.25,
  plinth: 0.16,
};
/** The flat that opens for the visitor: third floor above the parking, front left. */
const OPEN = { floor: 3, width: 1.78, depth: 1.7 };
const WALL = 0.1;
const SLAB = 0.12;
const WINDOW = { w: 0.92, h: 0.62 };
const DOOR = { w: 0.82, h: 0.84 };
const BALCONY_X = 1.65;
const FREE = ['F-3-0', 'R-1-1', 'F-5-1', 'L-4-0'] as const;
type FreeKey = (typeof FREE)[number];
export type FreePane = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;

export interface Block {
  group: THREE.Group;
  /** Each storey with the roof last. They stack up, part and slide out. */
  storeys: THREE.Group[];
  openStorey: THREE.Group;
  hinge: THREE.Group;
  room: Room;
  roomLight: THREE.PointLight;
  free: Record<FreeKey, FreePane>;
  /** Laundry on the roof line, moved by the wind. */
  laundry: THREE.Group;
  anchors: { room: THREE.Object3D; cost: THREE.Object3D };
}

/** A framed opening seen from outside: sunshade, sill, sliding sashes and the security grill. */
function windowFrame(shapes: Shapes, m: Palette): Template {
  const { w, h } = WINDOW;
  const out = new Batch();
  out.put(m.concrete, shapes.box(w + 0.26, 0.045, 0.34), [0, h / 2 + 0.075, 0.16]);
  out.put(m.trim, shapes.box(w + 0.13, 0.04, 0.17), [0, -h / 2 - 0.02, 0.02]);
  for (const side of [-1, 1])
    out.put(m.trim, shapes.box(0.05, h + 0.03, 0.03), [side * (w / 2 + 0.03), 0, 0.012]);
  sashes(out, shapes, m, w, h);
  for (let i = 0; i <= 8; i++)
    out.put(m.steel, shapes.box(0.011, h, 0.011, 0), [(i / 8 - 0.5) * (w - 0.03), 0, -0.014]);
  for (const y of [-0.3, -0.1, 0.1, 0.3])
    out.put(m.steel, shapes.box(w, 0.012, 0.012, 0), [0, y, -0.02]);
  return out.template();
}

function doorFrame(shapes: Shapes, m: Palette): Template {
  const out = new Batch();
  sashes(out, shapes, m, DOOR.w, DOOR.h);
  return out.template();
}

function sashes(out: Batch, shapes: Shapes, m: Palette, w: number, h: number) {
  for (const side of [-1, 1]) {
    out.put(m.aluminium, shapes.box(0.03, h, 0.03, 0.005), [side * (w / 2 - 0.015), 0, -0.065]);
    out.put(m.aluminium, shapes.box(w, 0.03, 0.03, 0.005), [0, side * (h / 2 - 0.015), -0.065]);
  }
  out.put(m.aluminium, shapes.box(0.034, h, 0.03, 0.005), [0, 0, -0.058]);
}

/** A pane with one of the eight rooms behind it. */
function paneShape(w: number, h: number, cell: number) {
  const geometry = new THREE.PlaneGeometry(w, h);
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++)
    uv.setXY(
      i,
      ((cell % 4) + 0.02 + uv.getX(i) * 0.96) / 4,
      (1 - Math.floor(cell / 4) + 0.02 + uv.getY(i) * 0.96) / 2,
    );
  return geometry;
}

export async function buildBlock(
  shapes: Shapes,
  m: Palette,
  turn: () => Promise<void>,
): Promise<Block> {
  const { width: W, depth: D, floor: H, floors, parking, plinth } = BLOCK;
  const { box, wall } = shapes;
  const group = new THREE.Group();
  const free = {} as Record<FreeKey, FreePane>;
  const frame = windowFrame(shapes, m);
  const door = doorFrame(shapes, m);
  const cavityX = -W / 2 + OPEN.width;
  const cavityZ = D / 2 - OPEN.depth;
  const wallHeight = H - SLAB;
  const hinge = new THREE.Group();
  hinge.position.set(-W / 2, 0, D / 2);
  const roomLight = new THREE.PointLight(0xffe0b8, 0, 2.6, 1.6);
  const anchors = { room: new THREE.Object3D(), cost: new THREE.Object3D() };
  let room: Room | undefined;

  /** Frame, grill and pane of one window. Free flats keep a pane of their own, so it can glow. */
  const glaze = (
    key: string,
    batch: Batch,
    parent: THREE.Object3D,
    at: readonly [number, number, number],
    turn: number,
    clear = false,
  ) => {
    batch.stamp(frame, at, turn);
    const seed = Array.from(key).reduce((sum, letter) => sum * 7 + letter.charCodeAt(0), 3);
    const inward = WALL - 0.012;
    const [x, y, z] = [at[0] - Math.sin(turn) * inward, at[1], at[2] - Math.cos(turn) * inward];
    const freeKey = FREE.find((item) => item === key);
    if (freeKey) {
      const pane = new THREE.Mesh(paneShape(WINDOW.w, WINDOW.h, 0), m.freePane());
      pane.position.set(x, y, z);
      pane.rotation.y = turn;
      pane.receiveShadow = true;
      parent.add(pane);
      free[freeKey] = pane;
      return;
    }
    batch.put(
      clear ? m.clearGlass : m.pane,
      paneShape(WINDOW.w, WINDOW.h, 1 + (seed % (PANE_CELLS - 1))),
      [x, y, z],
      [0, turn, 0],
    );
  };

  buildParking(shapes, m).into(group);

  const storeys: THREE.Group[] = [];
  for (let f = 0; f < floors; f++) {
    await turn();
    const storey = new THREE.Group();
    storeys.push(storey);
    group.add(storey);
    const y = plinth + parking + f * H;
    const middle = y + SLAB + wallHeight / 2;
    const eye = middle + wallHeight * 0.02;
    const opening = { y: eye - middle, ...WINDOW };
    const batch = new Batch();
    const isOpen = f === OPEN.floor;

    batch.put(m.concrete, box(W + 0.2, SLAB, D + 0.2, 0.018), [0, y + SLAB / 2, 0]);
    // The front: plaster on the left, brick behind the balconies on the right.
    const from = isOpen ? cavityX : -W / 2;
    const plaster = 0.86 - from;
    const centre = from + plaster / 2;
    const fronts = isOpen ? [0] : [-1.65, 0];
    batch.put(
      m.stucco,
      wall(
        plaster,
        wallHeight,
        WALL,
        fronts.map((x) => ({ x: x - centre, ...opening })),
      ),
      [centre, middle, D / 2 - WALL],
    );
    const brickWidth = W / 2 - 0.86;
    const brickCentre = 0.86 + brickWidth / 2;
    const doorY = middle - wallHeight / 2 + 0.03 + DOOR.h / 2;
    batch.put(
      m.brick,
      wall(brickWidth, wallHeight, WALL, [
        { x: BALCONY_X - brickCentre, y: doorY - middle, ...DOOR },
      ]),
      [brickCentre, middle, D / 2 - WALL],
    );
    batch.stamp(door, [BALCONY_X, doorY, D / 2]);
    batch.put(m.pane, paneShape(DOOR.w, DOOR.h, 1 + ((f * 3 + 2) % (PANE_CELLS - 1))), [
      BALCONY_X,
      doorY,
      D / 2 - WALL + 0.012,
    ]);
    // The sides and the back.
    const sideHoles = [-0.9, 0.9].map((x) => ({ x, ...opening }));
    for (const side of [1, -1])
      batch.put(
        m.stucco,
        wall(D - WALL * 2, wallHeight, WALL, sideHoles),
        [side * (W / 2 - WALL), middle, 0],
        [0, (side * Math.PI) / 2, 0],
      );
    batch.put(
      m.stucco,
      wall(
        W,
        wallHeight,
        WALL,
        [-1.2, 1.2].map((x) => ({ x, ...opening })),
      ),
      [0, middle, -D / 2 + WALL],
      [0, Math.PI, 0],
    );

    const inner = W / 2 - WALL;
    if (isOpen) {
      const rear = cavityZ + D / 2 - WALL;
      batch.put(m.concrete, box(inner * 2, wallHeight, rear, 0), [0, middle, cavityZ - rear / 2]);
      const beside = inner - cavityX;
      batch.put(m.concrete, box(beside, wallHeight, OPEN.depth - WALL, 0), [
        cavityX + beside / 2,
        middle,
        cavityZ + (OPEN.depth - WALL) / 2,
      ]);
      // The painted inside of the room, with the side window cut through it.
      const [skin, insideX] = [0.016, -W / 2 + WALL];
      batch.put(m.roomWall, box(OPEN.width - WALL, wallHeight, skin, 0), [
        insideX + (OPEN.width - WALL) / 2,
        middle,
        cavityZ + skin / 2,
      ]);
      batch.put(m.roomWall, box(skin, wallHeight, OPEN.depth, 0), [
        cavityX - skin / 2,
        middle,
        cavityZ + OPEN.depth / 2,
      ]);
      const deep = OPEN.depth - WALL;
      batch.put(
        m.roomWall,
        wall(deep, wallHeight, skin, [{ x: cavityZ + deep / 2 - 0.9, ...opening }]),
        [insideX, middle, cavityZ + deep / 2],
        [0, Math.PI / 2, 0],
      );
      room = furnishRoom(shapes, m, storey, [-W / 2, y + SLAB, cavityZ]);
      roomLight.position.set(cavityX - 0.9, y + H - 0.16, cavityZ + 0.95);
      anchors.room.position.set(
        -W / 2 + OPEN.width / 2,
        middle + 0.04,
        cavityZ + OPEN.depth * 0.55,
      );
      anchors.cost.position.set(W / 2, middle + 0.1, D / 2);
      storey.add(roomLight, anchors.room, anchors.cost, hinge);
      buildDoorWall(shapes, m, hinge, middle, opening, (panel) =>
        glaze(`F-${f}-0`, panel, hinge, [-1.65 + W / 2, eye, 0], 0),
      );
    } else {
      batch.put(m.concrete, box(inner * 2, wallHeight, D - WALL * 2, 0), [0, middle, 0]);
      glaze(`F-${f}-0`, batch, storey, [-1.65, eye, D / 2], 0);
    }
    glaze(`F-${f}-1`, batch, storey, [0, eye, D / 2], 0);
    for (const [i, z] of [-0.9, 0.9].entries()) {
      glaze(`R-${f}-${i}`, batch, storey, [W / 2, eye, z], Math.PI / 2);
      glaze(`L-${f}-${i}`, batch, storey, [-W / 2, eye, z], -Math.PI / 2, isOpen && i === 1);
    }
    for (const [i, x] of [-1.2, 1.2].entries())
      glaze(`K-${f}-${i}`, batch, storey, [x, eye, -D / 2], Math.PI);

    dressSide(shapes, m, batch, f, y);
    buildBalcony(shapes, m, batch, f, y);
    rainOn(m, batch, y, isOpen);
    batch.into(storey);
  }
  await turn();

  const roof = new THREE.Group();
  group.add(roof);
  storeys.push(roof);
  const laundry = buildRoof(shapes, m, roof, plinth + parking + floors * H);
  const openStorey = storeys[OPEN.floor];
  if (!room || !openStorey) throw new Error('The block has no floor to open.');
  // The balcony bay is framed by a brick fin that runs the full height of each floor.
  storeys.slice(0, floors).forEach((storey, f) => {
    const fin = new Batch().put(m.brick, box(0.12, H, 0.1), [
      0.86,
      plinth + parking + f * H + H / 2,
      D / 2 + 0.05,
    ]);
    fin.into(storey);
  });
  return { group, storeys, openStorey, hinge, room, roomLight, free, laundry, anchors };
}

/** The front wall of the open flat. It turns on its left edge and carries its window along. */
function buildDoorWall(
  { box, wall }: Shapes,
  m: Palette,
  hinge: THREE.Group,
  middle: number,
  opening: { y: number; w: number; h: number },
  addWindow: (batch: Batch) => void,
) {
  const height = BLOCK.floor - SLAB;
  const x = -1.65 + BLOCK.width / 2 - OPEN.width / 2;
  const batch = new Batch();
  batch.put(m.stucco, wall(OPEN.width, height, WALL, [{ x, ...opening }]), [
    OPEN.width / 2,
    middle,
    -WALL,
  ]);
  batch.put(
    m.roomWall,
    wall(OPEN.width - 0.02, height - 0.02, 0.012, [{ x: -x, ...opening }]),
    [OPEN.width / 2, middle, -WALL],
    [0, Math.PI, 0],
  );
  // An iron pivot, so the wall reads as something that was made to open.
  for (const y of [-0.38, 0.38]) batch.put(m.steel, box(0.05, 0.12, 0.05), [0.0, middle + y, 0.01]);
  addWindow(batch);
  batch.into(hinge);
}

/** Open parking on columns with the stair core, a boundary wall and the gate. */
function buildParking({ box, profile, rod }: Shapes, m: Palette) {
  const { width: W, depth: D, parking, plinth } = BLOCK;
  const batch = new Batch();
  const [halfX, halfZ, height] = [W / 2 + 0.7, D / 2 + 0.7, 0.66];
  batch.put(m.concrete, box(halfX * 2, plinth, halfZ * 2, 0.02), [0, plinth / 2, 0]);
  for (const x of [-W / 2 + 0.18, -0.1, W / 2 - 0.18])
    for (const z of [-D / 2 + 0.18, D / 2 - 0.18])
      batch.put(m.stucco, box(0.28, parking, 0.28, 0.02), [x, plinth + parking / 2, z]);
  batch.put(m.brick, box(1.8, parking, 1.3), [0.2, plinth + parking / 2, -D / 2 + 0.75]);
  for (let i = 0; i < 9; i++)
    batch.put(m.steel, box(0.014, 0.86, 0.02, 0), [0 + i * 0.055, plinth + 0.44, -0.48]);
  batch.put(m.lamp, box(0.42, 0.02, 0.09, 0), [0.7, plinth + parking - 0.02, 0.6]);

  const run = (w: number, d: number, x: number, z: number) => {
    batch.put(m.boundary, box(w, height, d), [x, plinth + height / 2, z]);
    batch.put(m.terracotta, box(w + 0.06, 0.05, d + 0.06), [x, plinth + height + 0.02, z]);
  };
  run(halfX * 2, 0.1, 0, -halfZ);
  run(0.1, halfZ * 2, -halfX, 0);
  run(0.1, halfZ * 2, halfX, 0);
  run(halfX + 0.82, 0.1, (-halfX + 0.82) / 2, halfZ);
  run(halfX - 2.58, 0.1, (halfX + 2.58) / 2, halfZ);
  for (const x of [0.82, 2.58]) {
    batch.put(m.brick, box(0.2, 0.98, 0.2), [x, plinth + 0.49, halfZ]);
    batch.put(m.concrete, box(0.27, 0.05, 0.27), [x, plinth + 1, halfZ]);
    batch.put(m.lamp, new THREE.SphereGeometry(0.06, 16, 12), [x, plinth + 1.08, halfZ]);
  }
  // The sheet-steel gate with its ribs and a To-Let board.
  for (const side of [-1, 1]) {
    const x = 1.7 + side * 0.39;
    batch.put(m.steel, box(0.76, 0.74, 0.03, 0.006), [x, plinth + 0.42, halfZ]);
    for (let i = 0; i < 7; i++)
      batch.put(m.shutter, box(0.022, 0.7, 0.022, 0), [
        x - 0.33 + i * 0.11,
        plinth + 0.42,
        halfZ + 0.022,
      ]);
  }
  batch.put(m.board, new THREE.PlaneGeometry(0.4, 0.25), [1.32, plinth + 0.56, halfZ + 0.045]);

  // A white saloon parked between the columns.
  const car: Parameters<Batch['put']>[2] = [-1.35, plinth, 0.45];
  const [cx, cy, cz] = car;
  batch.put(
    m.car,
    profile(
      [
        [-0.86, 0.13],
        [0.86, 0.13],
        [0.9, 0.27],
        [0.82, 0.36],
        [0.42, 0.41],
        [-0.62, 0.43],
        [-0.88, 0.4],
        [-0.91, 0.24],
      ],
      0.7,
      0.05,
    ),
    car,
  );
  const cabin = [
    [-0.62, 0.4],
    [0.46, 0.38],
    [0.16, 0.62],
    [-0.4, 0.63],
  ] as const;
  batch.put(m.solar, profile(cabin, 0.6, 0.03), car);
  batch.put(m.car, box(0.5, 0.03, 0.54), [cx - 0.12, cy + 0.63, cz]);
  for (const x of [-0.54, 0.54])
    for (const z of [-0.33, 0.33]) {
      batch.put(m.rubber, rod(0.14, 0.09, 20), [cx + x, cy + 0.14, cz + z], [Math.PI / 2, 0, 0]);
      batch.put(
        m.aluminium,
        rod(0.085, 0.095, 14),
        [cx + x, cy + 0.14, cz + z],
        [Math.PI / 2, 0, 0],
      );
    }
  return batch;
}

/** The lane side: a rain pipe, air conditioners and louvred sunshades. */
function dressSide({ box, rod }: Shapes, m: Palette, batch: Batch, f: number, y: number) {
  const { width: W, depth: D, floor: H } = BLOCK;
  const x = W / 2;
  batch.put(m.brick, box(0.035, H - SLAB, 0.56), [x + 0.014, y + SLAB + (H - SLAB) / 2, 0]);
  batch.put(m.enamel, rod(0.026, H, 10), [x + 0.045, y + H / 2, D / 2 - 0.2]);
  batch.put(m.steel, box(0.07, 0.02, 0.08, 0), [x + 0.035, y + 0.62, D / 2 - 0.2]);
  if (f % 2) {
    for (let i = 0; i < 6; i++)
      batch.put(
        m.shutter,
        box(0.12, 0.018, 0.86, 0.004),
        [x + 0.12, y + 0.7 + i * 0.062, -0.9],
        [0, 0, -0.35],
      );
    return;
  }
  const unit = [x + 0.17, y + 0.45, 0] as const;
  batch.put(m.enamel, box(0.18, 0.31, 0.44, 0.018), unit);
  batch.put(m.steel, rod(0.118, 0.012, 24), [unit[0] + 0.09, unit[1], -0.06], [0, 0, Math.PI / 2]);
  for (let i = -3; i <= 3; i++)
    batch.put(m.enamel, box(0.008, 0.008, 0.235, 0), [unit[0] + 0.1, unit[1] + i * 0.034, -0.06]);
  for (const z of [-0.15, 0.15])
    batch.put(m.steel, box(0.2, 0.018, 0.02, 0), [x + 0.12, unit[1] - 0.17, z]);
  batch.put(m.enamel, rod(0.012, 0.5, 6), [x + 0.045, unit[1] - 0.36, 0.17]);
}

/** Half the balconies are caged to the ceiling and half are open, as on most blocks here. */
function buildBalcony(shapes: Shapes, m: Palette, batch: Batch, f: number, y: number) {
  const { box, rod, wire } = shapes;
  const front = BLOCK.depth / 2;
  const [w, reach, floor] = [1.5, 0.6, y + 0.155];
  const edge = front + reach;
  batch.put(m.concrete, box(w + 0.06, 0.08, reach, 0.016), [BALCONY_X, floor, front + reach / 2]);
  batch.put(m.terracotta, box(w, 0.32, 0.05), [BALCONY_X, floor + 0.2, edge - 0.025]);
  batch.put(m.trim, box(w + 0.05, 0.03, 0.085), [BALCONY_X, floor + 0.37, edge - 0.025]);
  for (const side of [-1, 1]) {
    const x = BALCONY_X + side * (w / 2 - 0.025);
    batch.put(m.terracotta, box(0.05, 0.32, reach - 0.05), [x, floor + 0.2, front + reach / 2]);
    batch.put(m.trim, box(0.085, 0.03, reach), [x, floor + 0.37, front + reach / 2]);
  }
  const caged = f % 2 === 1;
  const [top, sill] = [y + BLOCK.floor, floor + 0.385];
  const height = caged ? top - sill : 0.17;
  const bars = caged ? 15 : 7;
  for (let i = 0; i <= bars; i++)
    batch.put(m.steel, box(0.012, height, 0.012, 0), [
      BALCONY_X + (i / bars - 0.5) * (w - 0.05),
      sill + height / 2,
      edge - 0.025,
    ]);
  for (const side of [-1, 1])
    for (let i = 1; i < (caged ? 5 : 2); i++)
      batch.put(m.steel, box(0.012, height, 0.012, 0), [
        BALCONY_X + side * (w / 2 - 0.025),
        sill + height / 2,
        edge - 0.025 - i * 0.13,
      ]);
  for (const rail of caged ? [0.16, 0.4] : [height])
    batch.put(
      m.steel,
      rod(0.012, w, 8),
      [BALCONY_X, sill + rail, edge - 0.025],
      [0, 0, Math.PI / 2],
    );

  if (f % 3 === 2) {
    const line = [BALCONY_X - 0.7, top - 0.16, edge - 0.2] as const;
    batch.put(m.steel, wire(line, [BALCONY_X + 0.7, line[1], line[2]], 0.02, 0.004));
    [m.maroon, m.cotton, m.sage].forEach((fabric, i) =>
      batch.put(fabric, clothShape(0.24, 0.3 + (i % 2) * 0.08, i + f), [
        BALCONY_X - 0.42 + i * 0.36,
        line[1] - 0.18 - (i % 2) * 0.04,
        line[2],
      ]),
    );
    return;
  }
  for (let j = 0; j < (f % 2 ? 2 : 3); j++) {
    const at = [BALCONY_X + [0.5, -0.5, 0.18][j]!, floor + 0.42, edge - 0.03] as const;
    plant(shapes, m, batch, at, f + j * 5);
  }
}

function plant(
  { rod }: Shapes,
  m: Palette,
  batch: Batch,
  [x, y, z]: readonly [number, number, number],
  seed: number,
) {
  batch.put(m.pot, rod(0.05, 0.11, 14, 0.075), [x, y + 0.02, z]);
  for (let k = 0; k < 11; k++) {
    const angle = k * 2.4 + seed;
    const length = 0.12 + 0.05 * Math.cos(angle * 3);
    batch.put(
      k % 2 ? m.leafDark : m.leafLight,
      new THREE.SphereGeometry(1, 6, 4),
      [x + 0.05 * Math.sin(angle), y + 0.1 + length * 0.6, z + 0.05 * Math.cos(angle)],
      [0.7 * Math.cos(angle), 0, -0.75 * Math.sin(angle)],
      [0.026, length, 0.012],
    );
  }
}

/** Cloth with a few folds, hung by its top edge. */
function clothShape(w: number, h: number, seed: number) {
  const geometry = new THREE.PlaneGeometry(w, h, 8, 6);
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const [x, y] = [position.getX(i), position.getY(i)];
    const drop = 0.5 - y / h;
    position.setZ(i, 0.016 * Math.sin(x * 34 + seed * 2) * (0.3 + drop));
  }
  geometry.computeVertexNormals();
  return geometry;
}

function rainOn(m: Palette, batch: Batch, y: number, isOpen: boolean) {
  const { width: W, depth: D } = BLOCK;
  const under = y + 0.32;
  const marks: [number, number, number, number][] = [
    [0, under, D / 2 + 0.004, 0],
    [W / 2 + 0.004, under, -0.9, Math.PI / 2],
    [W / 2 + 0.004, under, 0.9, Math.PI / 2],
  ];
  if (!isOpen) marks.push([-1.65, under, D / 2 + 0.004, 0]);
  for (const [x, at, z, turn] of marks)
    batch.put(m.rain, new THREE.PlaneGeometry(0.98, 0.36), [x, at, z], [0, turn, 0]);
}

/** Parapet, stair room, black water tanks, a solar panel, plants and the washing line. */
function buildRoof(shapes: Shapes, m: Palette, roof: THREE.Group, y: number) {
  const { box, rod, wire } = shapes;
  const { width: W, depth: D } = BLOCK;
  const batch = new Batch();
  const top = y + SLAB;
  batch.put(m.concrete, box(W + 0.2, SLAB, D + 0.2, 0.018), [0, y + SLAB / 2, 0]);
  for (const side of [-1, 1]) {
    batch.put(m.stucco, box(W + 0.2, 0.36, 0.09), [0, top + 0.18, side * (D / 2 + 0.055)]);
    batch.put(m.terracotta, box(W + 0.26, 0.04, 0.14), [0, top + 0.37, side * (D / 2 + 0.055)]);
    batch.put(m.stucco, box(0.09, 0.36, D + 0.02), [side * (W / 2 + 0.055), top + 0.18, 0]);
    batch.put(m.terracotta, box(0.14, 0.04, D + 0.26), [side * (W / 2 + 0.055), top + 0.37, 0]);
  }
  const stair = [-1.25, -0.75] as const;
  batch.put(m.brick, box(1.55, 1, 1.35), [stair[0], top + 0.5, stair[1]]);
  batch.put(m.concrete, box(1.78, 0.08, 1.58, 0.016), [stair[0], top + 1.04, stair[1]]);
  batch.put(m.shutter, box(0.44, 0.8, 0.04, 0.008), [stair[0] + 0.2, top + 0.4, stair[1] + 0.685]);
  for (const x of [-0.38, 0.38]) {
    const at = [stair[0] + x, stair[1]] as const;
    batch.put(m.tank, rod(0.3, 0.58, 32), [at[0], top + 1.38, at[1]]);
    batch.put(m.tank, rod(0.3, 0.1, 32, 0.14), [at[0], top + 1.72, at[1]]);
    batch.put(m.tank, rod(0.1, 0.05, 20), [at[0], top + 1.79, at[1]]);
    for (let k = 0; k < 6; k++)
      batch.put(
        m.tank,
        new THREE.TorusGeometry(0.3, 0.014, 8, 32),
        [at[0], top + 1.14 + k * 0.095, at[1]],
        [Math.PI / 2, 0, 0],
      );
    batch.put(m.enamel, rod(0.014, 1.1, 8), [at[0], top + 0.55, stair[1] + 0.7]);
  }
  // Two solar panels: every new block in Dhaka needs them for its electricity connection.
  for (const x of [1.35, 1.98]) {
    batch.put(m.solar, box(0.58, 0.025, 0.95, 0.006), [x, top + 0.4, -1.0], [0.42, 0, 0]);
    batch.put(m.aluminium, box(0.6, 0.018, 0.02, 0), [x, top + 0.42, -1.0], [0.42, 0, 0]);
    for (const z of [-1.36, -0.64]) batch.put(m.steel, rod(0.012, 0.4, 6), [x, top + 0.18, z]);
  }
  for (const [i, x] of [0.1, 0.55, 2.3].entries())
    plant(shapes, m, batch, [x, top + 0.06, D / 2 - 0.2], i * 3);

  const [left, right, height] = [-0.1, 2.25, top + 0.72];
  for (const x of [left, right]) batch.put(m.steel, rod(0.014, 0.74, 8), [x, top + 0.37, 0.55]);
  batch.put(m.steel, wire([left, height, 0.55], [right, height, 0.55], 0.03, 0.005));
  batch.into(roof);

  const laundry = new THREE.Group();
  laundry.position.set(0, height - 0.02, 0.55);
  const washing = new Batch();
  [m.maroon, m.cotton, m.sage, m.sand, m.navy].forEach((fabric, i) => {
    const h = 0.36 + (i % 3) * 0.07;
    washing.put(fabric, clothShape(0.3, h, i), [0.28 + i * 0.42, -h / 2 - 0.012, 0]);
  });
  washing.into(laundry);
  roof.add(laundry);
  return laundry;
}
