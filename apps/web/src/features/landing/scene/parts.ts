import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type Triple = readonly [number, number, number];
export interface Hole {
  x: number;
  y: number;
  w: number;
  h: number;
}
export type Template = readonly { material: THREE.Material; geometry: THREE.BufferGeometry }[];

const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
/** Texture coordinates in model units along each triangle's main axis, so every part shares one scale. */
function worldScale(source: THREE.BufferGeometry) {
  const geometry = source.index ? source.toNonIndexed() : source;
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < position.count; i += 3) {
    a.fromBufferAttribute(position, i);
    b.fromBufferAttribute(position, i + 1).sub(a);
    c.fromBufferAttribute(position, i + 2).sub(a);
    b.cross(c);
    const [x, y, z] = [Math.abs(b.x), Math.abs(b.y), Math.abs(b.z)];
    for (let k = i; k < i + 3; k++) {
      if (x >= y && x >= z) uv.setXY(k, position.getZ(k), position.getY(k));
      else if (y >= z) uv.setXY(k, position.getX(k), position.getZ(k));
      else uv.setXY(k, position.getX(k), position.getY(k));
    }
  }
  return geometry;
}

/** Shapes for the model. `fine` rounds the edges, so corners catch the light as real plaster does. */
export function createShapes(fine: boolean) {
  const box = (w: number, h: number, d: number, radius = 0.012) => {
    const rounded = fine && radius > 0 && Math.min(w, h, d) > radius * 2.2;
    return worldScale(
      rounded ? new RoundedBoxGeometry(w, h, d, 1, radius) : new THREE.BoxGeometry(w, h, d),
    );
  };
  /** A wall with real openings: centred on x and y, its outer face at z = depth. */
  const wall = (w: number, h: number, depth: number, holes: readonly Hole[] = []) => {
    const corners = (x: number, y: number, hw: number, hh: number) => [
      new THREE.Vector2(x - hw, y - hh),
      new THREE.Vector2(x + hw, y - hh),
      new THREE.Vector2(x + hw, y + hh),
      new THREE.Vector2(x - hw, y + hh),
    ];
    const shape = new THREE.Shape(corners(0, 0, w / 2, h / 2));
    for (const hole of holes)
      shape.holes.push(new THREE.Path(corners(hole.x, hole.y, hole.w / 2, hole.h / 2).reverse()));
    const bevel = fine ? Math.min(0.01, depth / 4) : 0;
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: depth - bevel * 2,
      bevelEnabled: fine,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelOffset: -bevel,
      bevelSegments: 1,
    });
    return worldScale(geometry.translate(0, 0, bevel));
  };
  /** A side view pushed out sideways with soft edges: car bodies and hoods. */
  const profile = (points: readonly (readonly [number, number])[], width: number, soft: number) =>
    new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), {
      depth: width - soft * 2,
      bevelEnabled: true,
      bevelThickness: soft,
      bevelSize: soft,
      bevelOffset: -soft,
      bevelSegments: fine ? 3 : 1,
    }).translate(0, 0, -width / 2 + soft);
  const rod = (radius: number, length: number, sides = fine ? 14 : 8, top = radius) =>
    new THREE.CylinderGeometry(top, radius, length, sides);
  /** A wire that hangs between two points. */
  const wire = (from: Triple, to: Triple, sag: number, radius = 0.008) => {
    const middle = from.map((v, i) => (v + (to[i] ?? 0)) / 2) as [number, number, number];
    middle[1] -= sag * 2;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(...from),
      new THREE.Vector3(...middle),
      new THREE.Vector3(...to),
    );
    return new THREE.TubeGeometry(curve, fine ? 28 : 14, radius, 4);
  };
  return { box, wall, profile, rod, wire };
}
export type Shapes = ReturnType<typeof createShapes>;

const matrix = new THREE.Matrix4();
const turnTo = new THREE.Quaternion();
const euler = new THREE.Euler();
const still: Triple = [0, 0, 0];

/** Collects the still parts of one group and joins them into a single mesh per material. */
export class Batch {
  private readonly parts = new Map<THREE.Material, THREE.BufferGeometry[]>();

  put(
    material: THREE.Material,
    geometry: THREE.BufferGeometry,
    at: Triple = still,
    turn: Triple = still,
    scale: Triple | number = 1,
  ) {
    const part = geometry.index ? geometry.toNonIndexed() : geometry;
    const size = typeof scale === 'number' ? ([scale, scale, scale] as const) : scale;
    matrix.compose(a.set(...at), turnTo.setFromEuler(euler.set(...turn)), b.set(...size));
    part.applyMatrix4(matrix);
    const list = this.parts.get(material) ?? [];
    list.push(part);
    this.parts.set(material, list);
    return this;
  }

  /** Places a copy of a finished assembly, such as a window with its frame and grill. */
  stamp(template: Template, at: Triple, turnY = 0) {
    for (const { material, geometry } of template)
      this.put(material, geometry.clone(), at, [0, turnY, 0]);
    return this;
  }

  /** The joined parts, to be stamped into other batches. */
  template(): Template {
    return Array.from(this.parts, ([material, parts]) => ({ material, geometry: join(parts) }));
  }

  into(parent: THREE.Object3D, shadow = true) {
    return Array.from(this.parts, ([material, parts]) => {
      const mesh = new THREE.Mesh(join(parts), material);
      mesh.castShadow = shadow;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    });
  }
}

function join(parts: THREE.BufferGeometry[]) {
  const [first] = parts;
  if (first && parts.length === 1) return first;
  const joined = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return joined;
}
