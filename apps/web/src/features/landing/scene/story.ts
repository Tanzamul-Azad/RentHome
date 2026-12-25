/** The scroll story's state. The landing timeline tweens these numbers; the scene reads them. */
export interface Story {
  /** Turn of the street under the camera, in radians. */
  rot: number;
  /** 0 to 1: the free flats light up and the afternoon turns to dusk. */
  glow: number;
  focus: number;
  zoom: number;
  lift: number;
  cost: number;
  /** -1 to 1: which side of the frame the building leaves free for the caption. */
  shift: number;
  build: number;
  dive: number;
  open: number;
  explode: number;
}

export interface ScreenPoint {
  x: number;
  y: number;
}

export interface SceneFrame {
  vacant: ScreenPoint[];
  room: ScreenPoint;
  cost: ScreenPoint;
}

export interface SceneOptions {
  /** The phone set: no ambient occlusion, plain edges, a smaller shadow map. */
  mobile?: boolean;
  /** Waits for a good moment for the next piece of set-up (see pace.ts). */
  turn?: () => Promise<void>;
  onFrame?: (frame: SceneFrame) => void;
}

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));
export const ease = (value: number) => {
  const t = clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
};
/** Moves toward a target at the same pace on a 60 Hz and a 180 Hz screen. */
export const damp = (from: number, to: number, speed: number, dt: number) =>
  lerp(from, to, 1 - Math.exp(-speed * dt));

/** Repeatable random numbers, so the street looks the same on every visit. */
export function seeded(seed: number) {
  let state = seed;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}
