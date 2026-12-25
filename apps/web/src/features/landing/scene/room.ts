import * as THREE from 'three';
import { Batch, type Shapes } from './parts';
import type { Palette } from './palette';

export interface Room {
  /** Ceiling fan blades. The scene turns them. */
  fan: THREE.Group;
  /** Desk lamp: its shade and its light. */
  lamp: {
    shade: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshStandardMaterial>;
    light: THREE.PointLight;
  };
}

/** A student's room. The origin is the rear left corner on the finished floor. */
export function furnishRoom(
  shapes: Shapes,
  m: Palette,
  parent: THREE.Group,
  origin: readonly [number, number, number],
): Room {
  const { box, rod } = shapes;
  const group = new THREE.Group();
  group.position.set(...origin);
  parent.add(group);
  const batch = new Batch();
  const put = (
    material: THREE.Material,
    [w, h, d]: readonly [number, number, number],
    at: readonly [number, number, number],
    radius = 0,
    turn: readonly [number, number, number] = [0, 0, 0],
  ) => batch.put(material, box(w, h, d, radius), at, turn);

  // Glazed tiles with a skirting, and a small rug.
  put(m.tiles, [1.68, 0.012, 1.7], [0.94, 0.006, 0.85]);
  put(m.maroon, [1.66, 0.05, 0.012], [0.93, 0.036, 0.024]);
  put(m.maroon, [0.012, 0.05, 1.68], [1.756, 0.036, 0.85]);
  put(m.maroon, [0.78, 0.012, 0.6], [1.16, 0.018, 1.22], 0.004);
  for (const side of [-1, 1]) {
    for (const inset of [0.215, 0.25])
      put(m.sand, [0.74, 0.002, 0.01], [1.16, 0.025, 1.22 + side * inset]);
    for (let i = 0; i < 25; i++)
      put(m.cotton, [0.008, 0.004, 0.034], [0.79 + i * 0.031, 0.015, 1.22 + side * 0.316]);
  }

  bed(shapes, m, batch);

  // Study table with an open book, a pen pot and a filter bottle; a slatted chair.
  for (const x of [1.14, 1.68])
    for (const z of [0.09, 0.38]) put(m.walnut, [0.026, 0.36, 0.026], [x, 0.19, z]);
  put(m.oak, [0.62, 0.034, 0.38], [1.41, 0.386, 0.235], 0.008);
  put(m.oak, [0.25, 0.09, 0.3], [1.575, 0.322, 0.24], 0.006);
  put(m.brass, [0.05, 0.009, 0.012], [1.575, 0.322, 0.396]);
  for (const side of [-1, 1])
    put(m.cotton, [0.1, 0.01, 0.14], [1.36 + 0.05 * side, 0.41, 0.28], 0, [0, 0, side * 0.07]);
  batch.put(m.navy, rod(0.02, 0.05, 14), [1.19, 0.428, 0.13]);
  for (const [i, lean] of [-0.2, 0.05, 0.24].entries())
    batch.put(m.brass, rod(0.003, 0.09, 5), [1.183 + i * 0.008, 0.475, 0.13], [0, 0, lean]);
  batch.put(m.clearGlass, rod(0.034, 0.13, 18), [1.27, 0.468, 0.12]);
  batch.put(m.navy, rod(0.02, 0.02, 14), [1.27, 0.543, 0.12]);
  for (const x of [1.235, 1.455])
    for (const z of [0.5, 0.7]) put(m.walnut, [0.02, 0.23, 0.02], [x, 0.127, z]);
  put(m.oak, [0.26, 0.024, 0.24], [1.345, 0.246, 0.6], 0.008);
  for (const x of [1.237, 1.345, 1.453])
    put(m.walnut, [0.018, 0.24, 0.016], [x, 0.366, 0.712], 0, [0.12, 0, 0]);
  put(m.oak, [0.262, 0.06, 0.02], [1.345, 0.478, 0.727], 0.006, [0.12, 0, 0]);

  // A shelf of books, the year's calendar, a clock and a bag on its hook.
  put(m.oak, [0.5, 0.022, 0.14], [1.33, 0.7, 0.086], 0.005);
  [m.navy, m.sand, m.maroon, m.walnut, m.sage, m.cotton, m.navy].forEach((cover, i) => {
    const h = 0.12 + ((i * 5) % 3) * 0.022;
    put(cover, [0.027, h, 0.09], [1.13 + i * 0.031, 0.711 + h / 2, 0.075], 0.003);
  });
  batch.put(m.pot, rod(0.026, 0.05, 14, 0.034), [1.49, 0.736, 0.086]);
  for (let k = 0; k < 12; k++) {
    const angle = k * 2.4;
    batch.put(
      k % 2 ? m.leafDark : m.leafLight,
      new THREE.SphereGeometry(1, 6, 4),
      [1.49 + 0.034 * Math.sin(angle), 0.79 - (k % 4) * 0.016, 0.09 + 0.034 * Math.cos(angle)],
      [0.8 * Math.cos(angle), 0, -1 * Math.sin(angle)],
      [0.015, 0.036, 0.006],
    );
  }
  batch.put(m.calendar, new THREE.PlaneGeometry(0.17, 0.255), [0.86, 0.66, 0.022]);
  put(m.brass, [0.18, 0.012, 0.01], [0.86, 0.79, 0.024]);
  batch.put(m.walnut, rod(0.062, 0.016, 28), [0.44, 0.8, 0.026], [Math.PI / 2, 0, 0]);
  batch.put(m.cotton, rod(0.052, 0.018, 28), [0.44, 0.8, 0.027], [Math.PI / 2, 0, 0]);
  put(m.navy, [0.004, 0.034, 0.003], [0.45, 0.813, 0.037], 0, [0, 0, -0.7]);
  put(m.navy, [0.003, 0.044, 0.003], [0.436, 0.816, 0.037], 0, [0, 0, 0.35]);
  put(m.navy, [0.19, 0.23, 0.08], [0.98, 0.14, 0.09], 0.03);
  put(m.sage, [0.13, 0.11, 0.03], [0.98, 0.1, 0.14], 0.014);

  curtains(shapes, m, batch);
  batch.into(group);

  const lamp = deskLamp(shapes, m, group);
  const fan = ceilingFan(shapes, m, group);
  return { fan, lamp };
}

function bed({ box }: Shapes, m: Palette, batch: Batch) {
  const soft = (
    material: THREE.Material,
    size: readonly [number, number, number],
    at: readonly [number, number, number],
    radius: number,
    turn: readonly [number, number, number] = [0, 0, 0],
  ) => batch.put(material, box(...size, radius), at, turn);
  for (const x of [0.2, 0.68])
    for (const z of [0.12, 1.08]) soft(m.walnut, [0.045, 0.12, 0.045], [x, 0.07, z], 0.006);
  soft(m.walnut, [0.62, 0.09, 1.06], [0.44, 0.15, 0.6], 0.01);
  soft(m.oak, [0.64, 0.44, 0.04], [0.44, 0.25, 0.05], 0.016);
  soft(m.cotton, [0.6, 0.1, 1.02], [0.44, 0.235, 0.61], 0.034);
  soft(m.cotton, [0.44, 0.1, 0.2], [0.44, 0.325, 0.19], 0.046, [0.22, 0, 0]);
  soft(m.sage, [0.22, 0.16, 0.08], [0.31, 0.36, 0.28], 0.036, [-0.4, 0.12, 0.1]);

  // The quilt falls over the sides and has a few creases.
  const quilt = new THREE.BoxGeometry(0.67, 0.05, 0.72, 34, 3, 34);
  const position = quilt.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const crease =
      0.006 * Math.sin(x * 26 + z * 9) +
      0.004 * Math.sin(z * 31 - x * 12) +
      0.003 * Math.sin(x * 70);
    const over = Math.max(0, Math.abs(x) - 0.275) / 0.06;
    position.setY(i, y + crease - 0.1 * Math.min(1, over * over));
  }
  quilt.computeVertexNormals();
  batch.put(m.sage, quilt, [0.44, 0.3, 0.8]);
  soft(m.cotton, [0.66, 0.036, 0.1], [0.44, 0.331, 0.45], 0.017);
}

/** Folded linen beside the side window. */
function curtains({ rod }: Shapes, m: Palette, batch: Batch) {
  batch.put(m.brass, rod(0.011, 1.34, 12), [0.17, 0.92, 0.72], [Math.PI / 2, 0, 0]);
  for (const [from, width] of [
    [0.1, 0.2],
    [1.16, 0.22],
  ] as const) {
    const cloth = new THREE.PlaneGeometry(width, 0.84, 44, 6);
    const position = cloth.getAttribute('position');
    for (let i = 0; i < position.count; i++) {
      const [x, y] = [position.getX(i), position.getY(i)];
      const spread = 1 + (0.5 - y / 0.84) * 0.14;
      position.setX(i, x * spread);
      position.setZ(i, 0.02 * Math.sin((x / width) * 38) * spread);
    }
    cloth.computeVertexNormals();
    batch.put(m.cotton, cloth, [0.17, 0.49, from + width / 2], [0, Math.PI / 2, 0]);
  }
}

function deskLamp({ box, rod }: Shapes, m: Palette, group: THREE.Group): Room['lamp'] {
  const at = [1.62, 0.403, 0.14] as const;
  new Batch()
    .put(m.brass, rod(0.046, 0.014, 24), [at[0], at[1] + 0.007, at[2]])
    .put(m.brass, box(0.01, 0.2, 0.01, 0), [at[0], at[1] + 0.1, at[2]])
    .into(group);
  const shade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.078, 0.095, 28, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0xffebc4,
      emissive: 0xffb765,
      emissiveIntensity: 0.8,
      side: THREE.DoubleSide,
    }),
  );
  shade.position.set(at[0], at[1] + 0.215, at[2]);
  const light = new THREE.PointLight(0xffb871, 0, 1.1, 1.6);
  light.position.set(at[0], at[1] + 0.16, at[2] + 0.03);
  group.add(shade, light);
  return { shade, light };
}

function ceilingFan({ box, rod }: Shapes, m: Palette, group: THREE.Group) {
  const [x, y, z] = [0.98, 0.86, 0.92];
  new Batch()
    .put(m.enamel, rod(0.008, 0.14, 8), [x, y + 0.07, z])
    .put(m.enamel, rod(0.03, 0.02, 16, 0.014), [x, y + 0.13, z])
    .into(group);
  const fan = new THREE.Group();
  fan.position.set(x, y, z);
  const blades = new Batch().put(m.enamel, rod(0.05, 0.036, 24, 0.042));
  for (let i = 0; i < 3; i++) {
    const angle = (i * Math.PI * 2) / 3;
    blades.put(
      m.enamel,
      box(0.32, 0.005, 0.072, 0),
      [Math.cos(angle) * 0.2, 0, -Math.sin(angle) * 0.2],
      [0.14, angle, 0],
    );
  }
  blades.into(fan);
  group.add(fan);
  return fan;
}
